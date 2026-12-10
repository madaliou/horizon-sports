"use server"

import { randomBytes } from "node:crypto"

import { connection } from "next/server"
import { z } from "zod"

import { prisma } from "@/lib/prisma"
import { poolOffer } from "@/modules/offers/pool"

const schema = z.object({
  place: z.enum(["gym", "pool"]),
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(32),
})

export type ConfirmOfferResult = { ok: true; reference: string } | { ok: false; error: "invalid" | "closed" }

export async function confirmOffer(input: { place: "gym" | "pool"; code: string; name: string; phone: string }): Promise<ConfirmOfferResult> {
  await connection()
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid" }
  const phone = parsed.data.phone.replace(/[^\d+]/g, "")
  if (!/^\+?\d{8,15}$/.test(phone)) return { ok: false, error: "invalid" }
  const name = parsed.data.name.replace(/\s+/g, " ").trim()
  const [firstName, ...rest] = name.split(" ")
  const lastName = rest.join(" ") || firstName
  const reference = `HS-${randomBytes(4).toString("hex").toUpperCase()}`

  if (parsed.data.place === "gym") return confirmGym(parsed.data.code, { firstName, lastName, phone, name, reference })
  return confirmPool(parsed.data.code, { firstName, lastName, phone, name, reference })
}

async function confirmGym(code: string, guest: Guest) {
  const plan = await prisma.subscriptionPlan.findFirst({
    where: { code, status: "ACTIVE", facilities: { some: { facility: { code: "GYM", deletedAt: null } } } },
    select: { id: true, price: true, durationDays: true, sessionCount: true },
  })
  if (!plan) return { ok: false, error: "closed" } as const
  const startsAt = new Date()
  const endsAt = new Date(startsAt)
  endsAt.setDate(endsAt.getDate() + plan.durationDays)
  await prisma.$transaction(async (tx) => {
    const customer = await ensureCustomer(tx, guest)
    const subscription = await tx.subscription.create({
      data: {
        reference: guest.reference,
        planId: plan.id,
        customerId: customer.id,
        status: "ACTIVE",
        startsAt,
        endsAt,
        remainingSessions: plan.sessionCount,
        pricePaid: plan.price,
        currency: "XOF",
      },
      select: { id: true },
    })
    const payment = await tx.payment.create({
      data: {
        reference: guest.reference,
        customerId: customer.id,
        subscriptionId: subscription.id,
        method: "OTHER",
        status: "SUCCESS",
        currency: "XOF",
        amount: plan.price,
        paidAt: new Date(),
      },
      select: { id: true },
    })
    await tx.receipt.create({ data: { number: guest.reference, paymentId: payment.id } })
  })
  return { ok: true, reference: guest.reference } as const
}

async function confirmPool(code: string, guest: Guest) {
  const offer = await poolOffer(code)
  const facility = await prisma.facility.findFirst({
    where: { code: "POOL", isPublic: true, deletedAt: null, status: "ACTIVE" },
    select: { id: true },
  })
  if (!offer || !facility) return { ok: false, error: "closed" } as const
  const visit = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))
  const next = new Date(visit.getTime() + 24 * 60 * 60 * 1000)
  await prisma.$transaction(async (tx) => {
    const customer = await ensureCustomer(tx, guest)
    const link = await createPoolRecord(tx, offer, facility.id, customer.id, guest, visit, next)
    const payment = await tx.payment.create({
      data: {
        reference: guest.reference,
        customerId: customer.id,
        method: "OTHER",
        status: "SUCCESS",
        currency: "XOF",
        amount: offer.amount,
        paidAt: new Date(),
        ...link,
      },
      select: { id: true },
    })
    await tx.receipt.create({ data: { number: guest.reference, paymentId: payment.id } })
  })
  return { ok: true, reference: guest.reference } as const
}

type Guest = { firstName: string; lastName: string; phone: string; name: string; reference: string }
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

async function ensureCustomer(tx: Tx, guest: Guest) {
  const existing = await tx.customer.findFirst({ where: { phone: guest.phone, deletedAt: null }, select: { id: true } })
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
        status: "EXPECTED",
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
        status: "EXPECTED",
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
      validationStatus: "NOT_REQUIRED",
      extraInfo: offer.code,
    },
    select: { id: true },
  })
  return { poolEventId: event.id }
}
