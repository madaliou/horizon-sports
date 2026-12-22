"use server"

import { randomBytes } from "node:crypto"

import { connection } from "next/server"
import { z } from "zod"

import { appOrigin } from "@/lib/env"
import { parsePhone, phoneLookupKeys } from "@/lib/phone"
import { prisma } from "@/lib/prisma"
import { poolOffer } from "@/modules/offers/pool"
import { createGymCheckout, fedapayMode } from "@/modules/payments/fedapay"

const schema = z.object({
  place: z.enum(["gym", "pool"]),
  code: z.string().trim().min(1).max(40),
  phone: z.string().trim().min(8).max(32),
  country: z.string().trim().optional().transform((value) => (value && value.length === 2 ? value : undefined)),
})

export type ConfirmOfferResult =
  | { ok: true; reference: string; payUrl?: string }
  | { ok: false; error: "invalid" | "closed" | "payment" }

export async function confirmOffer(input: {
  place: "gym" | "pool"
  code: string
  phone: string
  country?: string
  locale?: "fr" | "en"
}): Promise<ConfirmOfferResult> {
  await connection()
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid" }
  const phone = parsePhone(parsed.data.phone, parsed.data.country)
  if (!phone) return { ok: false, error: "invalid" }
  const reference = `HS-${randomBytes(4).toString("hex").toUpperCase()}`
  const locale = input.locale === "en" ? "en" : "fr"
  const guest = { firstName: phone.e164, lastName: phone.e164, phone: phone.e164, name: phone.e164, country: phone.iso, national: phone.national, reference }

  if (parsed.data.place === "gym") return confirmGym(parsed.data.code, guest, locale)
  return confirmPool(parsed.data.code, guest, locale)
}

async function confirmGym(code: string, guest: Guest, locale: "fr" | "en") {
  const plan = await prisma.subscriptionPlan.findFirst({
    where: { code, status: "ACTIVE", facilities: { some: { facility: { code: "GYM", deletedAt: null } } } },
    select: { id: true, name: true, price: true, sessionCount: true },
  })
  if (!plan) return { ok: false, error: "closed" } as const
  if (fedapayMode() !== "fedapay") return { ok: false, error: "payment" } as const

  const created = await prisma.$transaction(async (tx) => {
    const customer = await ensureCustomer(tx, guest)
    const subscription = await tx.subscription.create({
      data: {
        reference: guest.reference,
        planId: plan.id,
        customerId: customer.id,
        status: "PENDING_PAYMENT",
        remainingSessions: plan.sessionCount,
        currency: "XOF",
      },
      select: { id: true },
    })
    const payment = await tx.payment.create({
      data: {
        reference: guest.reference,
        customerId: customer.id,
        subscriptionId: subscription.id,
        method: "FEDAPAY",
        status: "PENDING",
        currency: "XOF",
        amount: plan.price,
      },
      select: { id: true },
    })
    return { paymentId: payment.id, subscriptionId: subscription.id }
  })

  const prefix = locale === "en" ? "/en" : ""
  const checkout = await createGymCheckout({
    amount: plan.price,
    description: `Horizon Sports · ${plan.name} · ${guest.reference}`,
    callbackUrl: `${appOrigin()}${prefix}/paiement/abonnement?ref=${guest.reference}`,
    firstName: guest.firstName,
    lastName: guest.lastName,
    phone: guest.national,
    country: guest.country,
  })
  if (!checkout.ok) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: created.paymentId }, data: { status: "FAILED" } })
      await tx.subscription.update({ where: { id: created.subscriptionId }, data: { status: "CANCELLED", cancelledAt: new Date() } })
      await tx.paymentAttempt.create({ data: { paymentId: created.paymentId, status: "FAILED", detail: checkout.detail.slice(0, 500) } })
    })
    return { ok: false, error: "payment" } as const
  }
  await prisma.payment.update({ where: { id: created.paymentId }, data: { providerRef: checkout.transactionId } })
  await prisma.paymentAttempt.create({
    data: { paymentId: created.paymentId, status: "PENDING", detail: `FedaPay ${checkout.transactionId}` },
  })
  return { ok: true, reference: guest.reference, payUrl: checkout.payUrl } as const
}

async function confirmPool(code: string, guest: Guest, locale: "fr" | "en") {
  const offer = await poolOffer(code)
  const facility = await prisma.facility.findFirst({
    where: { code: "POOL", isPublic: true, deletedAt: null, status: "ACTIVE" },
    select: { id: true },
  })
  if (!offer || !facility) return { ok: false, error: "closed" } as const
  if (offer.amount <= 0) return { ok: false, error: "closed" } as const
  if (fedapayMode() !== "fedapay") return { ok: false, error: "payment" } as const
  const visit = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))
  const next = new Date(visit.getTime() + 24 * 60 * 60 * 1000)
  const created = await prisma.$transaction(async (tx) => {
    const customer = await ensureCustomer(tx, guest)
    const link = await createPoolRecord(tx, offer, facility.id, customer.id, guest, visit, next)
    const payment = await tx.payment.create({
      data: {
        reference: guest.reference,
        customerId: customer.id,
        method: "FEDAPAY",
        status: "PENDING",
        currency: "XOF",
        amount: offer.amount,
        ...link,
      },
      select: { id: true },
    })
    return { paymentId: payment.id, link }
  })

  const prefix = locale === "en" ? "/en" : ""
  const checkout = await createGymCheckout({
    amount: offer.amount,
    description: `Horizon Sports · ${offer.name} · ${guest.reference}`,
    callbackUrl: `${appOrigin()}${prefix}/paiement/piscine?ref=${guest.reference}`,
    firstName: guest.firstName,
    lastName: guest.lastName,
    phone: guest.national,
    country: guest.country,
  })
  if (!checkout.ok) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: created.paymentId }, data: { status: "FAILED" } })
      await tx.paymentAttempt.create({ data: { paymentId: created.paymentId, status: "FAILED", detail: checkout.detail.slice(0, 500) } })
    })
    return { ok: false, error: "payment" } as const
  }
  await prisma.payment.update({ where: { id: created.paymentId }, data: { providerRef: checkout.transactionId } })
  await prisma.paymentAttempt.create({
    data: { paymentId: created.paymentId, status: "PENDING", detail: `FedaPay ${checkout.transactionId}` },
  })
  return { ok: true, reference: guest.reference, payUrl: checkout.payUrl } as const
}

type Guest = { firstName: string; lastName: string; phone: string; name: string; country: string; national: string; reference: string }
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

async function ensureCustomer(tx: Tx, guest: Guest) {
  const existing = await tx.customer.findFirst({ where: { phone: { in: phoneLookupKeys(guest.phone) }, deletedAt: null }, select: { id: true } })
  if (existing) return existing
  return tx.customer.create({
    data: { code: `C-${randomBytes(4).toString("hex")}`, firstName: guest.firstName, lastName: guest.lastName, phone: guest.phone },
    select: { id: true },
  })
}

async function createPoolRecord(
  tx: Tx,
  offer: NonNullable<Awaited<ReturnType<typeof poolOffer>>>,
  facilityId: string,
  customerId: string,
  guest: Guest,
  visit: Date,
  next: Date,
) {
  if (offer.kind === "entry") {
    const entry = await tx.poolEntry.create({
      data: {
        reference: guest.reference,
        facilityId,
        customerId,
        visitDate: visit,
        amount: offer.amount,
        currency: "XOF",
        status: "CANCELLED",
        notes: offer.code,
      },
      select: { id: true },
    })
    return { poolEntryId: entry.id }
  }
  if (offer.kind === "group") {
    const group = await tx.poolGroupVisit.create({
      data: {
        reference: guest.reference,
        facilityId,
        customerId,
        responsibleName: guest.name,
        phone: guest.phone,
        visitDate: visit,
        partySize: 1,
        amount: offer.amount,
        currency: "XOF",
        status: "CANCELLED",
        notes: offer.code,
      },
      select: { id: true },
    })
    return { poolGroupVisitId: group.id }
  }
  const event = await tx.poolEvent.create({
    data: {
      reference: guest.reference,
      facilityId,
      customerId,
      eventType: "GROUP_ACTIVITY",
      title: offer.name,
      responsibleName: guest.name,
      startsAt: visit,
      endsAt: next,
      partySize: 1,
      amount: offer.amount,
      currency: "XOF",
      validationStatus: "REJECTED",
      extraInfo: offer.code,
    },
    select: { id: true },
  })
  return { poolEventId: event.id }
}
