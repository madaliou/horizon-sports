"use server"

import { randomBytes } from "node:crypto"

import { connection } from "next/server"
import { z } from "zod"

import { appOrigin } from "@/lib/env"
import { parsePhone, phoneLookupKeys } from "@/lib/phone"
import { prisma } from "@/lib/prisma"
import { BOOKING_HORIZON_DAYS, isSlotStart } from "@/modules/bookings/slots"
import { createCheckout, fedapayMode } from "@/modules/payments/fedapay"

/** La plage reste bloquée le temps du paiement FedaPay, puis se libère si le paiement n'aboutit pas. */
const HOLD_MS = 30 * 60 * 1000

const schema = z.object({
  slug: z.string().trim().min(1).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  phone: z.string().trim().min(8).max(32),
  country: z.string().trim().optional().transform((value) => (value && value.length === 2 ? value : undefined)),
})

export type ConfirmPitchResult =
  | { ok: true; reference: string; payUrl: string }
  | { ok: false; error: "invalid" | "taken" | "closed" | "past" | "payment" }

export async function confirmPitch(input: {
  slug: string
  date: string
  time: string
  phone: string
  country?: string
  locale?: "fr" | "en"
}): Promise<ConfirmPitchResult> {
  await connection()
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid" }

  const parsedPhone = parsePhone(parsed.data.phone, parsed.data.country)
  if (!parsedPhone) return { ok: false, error: "invalid" }
  const phone = parsedPhone.e164
  const name = phone
  const [hour, minute] = parsed.data.time.split(":").map(Number)
  const [year, month, day] = parsed.data.date.split("-").map(Number)
  if (!isSlotStart(hour, minute)) return { ok: false, error: "invalid" }

  const startsAt = new Date(year, month - 1, day, hour, minute, 0, 0)
  const endsAt = new Date(startsAt.getTime() + 90 * 60 * 1000)
  const now = new Date()
  if (Number.isNaN(startsAt.getTime()) || startsAt <= now) return { ok: false, error: "past" }
  const horizon = new Date(now)
  horizon.setHours(0, 0, 0, 0)
  horizon.setDate(horizon.getDate() + BOOKING_HORIZON_DAYS + 1)
  if (startsAt >= horizon) return { ok: false, error: "closed" }

  const facility = await prisma.facility.findFirst({
    where: { slug: parsed.data.slug, isPublic: true, deletedAt: null, bookingMode: "EXCLUSIVE", status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      priceRules: {
        where: { active: true },
        select: { id: true, amount: true, validFrom: true, validTo: true },
      },
    },
  })
  if (!facility) return { ok: false, error: "closed" }
  if (fedapayMode() !== "fedapay") return { ok: false, error: "payment" }

  const tariff = soleTariff(facility.priceRules, startsAt)
  if (tariff.amount <= 0) return { ok: false, error: "closed" }
  const reference = `HS-${randomBytes(4).toString("hex").toUpperCase()}`
  const [firstName, ...rest] = name.split(" ")
  const lastName = rest.join(" ") || firstName
  const holdExpiresAt = new Date(now.getTime() + HOLD_MS)
  let paymentId = ""

  try {
    paymentId = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM Facility WHERE id = ${facility.id} FOR UPDATE`
      const closure = await tx.facilityClosure.findFirst({
        where: { facilityId: facility.id, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
        select: { id: true },
      })
      if (closure) throw new Error("closed")
      const rows = await tx.booking.findMany({
        where: {
          facilityId: facility.id,
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
          status: { in: ["CONFIRMED", "COMPLETED", "HOLD", "PENDING_VALIDATION"] },
        },
        select: { status: true, holdExpiresAt: true, kind: true },
      })
      const blocked = rows.some((row) => {
        if (row.status === "HOLD" && (!row.holdExpiresAt || row.holdExpiresAt <= now)) return false
        if (row.status === "PENDING_VALIDATION" && row.kind !== "ADMIN_BLOCK") return false
        return true
      })
      if (blocked) throw new Error("taken")

      const existing = await tx.customer.findFirst({
        where: { phone: { in: phoneLookupKeys(phone) }, deletedAt: null },
        select: { id: true },
      })
      const customer =
        existing ??
        (await tx.customer.create({
          data: { code: `C-${randomBytes(4).toString("hex")}`, firstName, lastName, phone },
          select: { id: true },
        }))
      const booking = await tx.booking.create({
        data: {
          reference,
          kind: "FACILITY_SLOT",
          status: "HOLD",
          holdExpiresAt,
          facilityId: facility.id,
          customerId: customer.id,
          startsAt,
          endsAt,
          currency: "XOF",
          unitAmount: tariff.amount,
          totalAmount: tariff.amount,
          priceRuleId: tariff.priceRuleId,
        },
        select: { id: true },
      })
      await tx.bookingParticipant.create({
        data: { bookingId: booking.id, customerId: customer.id, displayName: name },
      })
      const payment = await tx.payment.create({
        data: {
          reference,
          customerId: customer.id,
          bookingId: booking.id,
          method: "FEDAPAY",
          status: "PENDING",
          currency: "XOF",
          amount: tariff.amount,
        },
        select: { id: true },
      })
      return payment.id
    })
  } catch (error) {
    if (error instanceof Error && error.message === "taken") return { ok: false, error: "taken" }
    if (error instanceof Error && error.message === "closed") return { ok: false, error: "closed" }
    throw error
  }

  const locale = input.locale === "en" ? "en" : "fr"
  const prefix = locale === "en" ? "/en" : ""
  const checkout = await createCheckout({
    amount: tariff.amount,
    description: `Horizon Sports · ${facility.name} · ${reference}`,
    callbackUrl: `${appOrigin()}${prefix}/paiement/reservation?ref=${reference}`,
    firstName,
    lastName,
    phone: parsedPhone.national,
    country: parsedPhone.iso,
  })
  if (!checkout.ok) {
    await releaseHold(paymentId, reference, checkout.detail)
    return { ok: false, error: "payment" }
  }
  await prisma.payment.update({ where: { id: paymentId }, data: { providerRef: checkout.transactionId } })
  await prisma.paymentAttempt.create({
    data: { paymentId, status: "PENDING", detail: `FedaPay ${checkout.transactionId}` },
  })
  return { ok: true, reference, payUrl: checkout.payUrl }
}

async function releaseHold(paymentId: string, reference: string, detail: string) {
  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "FAILED" } })
    await tx.booking.updateMany({
      where: { reference, status: "HOLD" },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: "Paiement en ligne indisponible." },
    })
    await tx.paymentAttempt.create({ data: { paymentId, status: "FAILED", detail: detail.slice(0, 500) } })
  })
}

function soleTariff(
  rules: { id: string; amount: number; validFrom: Date | null; validTo: Date | null }[],
  day: Date,
) {
  const matching = rules.filter((rule) => (!rule.validFrom || rule.validFrom <= day) && (!rule.validTo || rule.validTo >= day))
  if (matching.length !== 1) return { amount: 0, priceRuleId: null }
  return { amount: matching[0].amount, priceRuleId: matching[0].id }
}
