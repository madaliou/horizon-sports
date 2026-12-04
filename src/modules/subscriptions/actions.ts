"use server"

import { randomBytes } from "node:crypto"

import { z } from "zod"

import { getAuthContext } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"

const schema = z.object({
  planId: z.string().trim().min(1),
  channel: z.enum(["ONLINE", "DESK"]),
  firstName: z.string().trim().max(120).optional(),
  lastName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(32).optional(),
  email: z.string().trim().max(255).optional(),
})

export type SubscribeState =
  | null
  | { error: "login" | "invalid" | "already" | "forbidden" }
  | { ok: true; reference: string; channel: "ONLINE" | "DESK" }

export async function subscribeGym(_state: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const parsed = schema.safeParse({
    planId: formData.get("planId"),
    channel: formData.get("channel"),
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
  })
  if (!parsed.success) return { error: "invalid" }

  const plan = await prisma.subscriptionPlan.findFirst({
    where: { id: parsed.data.planId, status: "ACTIVE", facilities: { some: { facility: { code: "GYM" } } } },
    select: { id: true, sessionCount: true },
  })
  if (!plan) return { error: "invalid" }

  const customerId =
    parsed.data.channel === "ONLINE" ? await onlineCustomer() : await deskCustomer(parsed.data)
  if (customerId === "login") return { error: "login" }
  if (customerId === "forbidden") return { error: "forbidden" }
  if (customerId === "invalid") return { error: "invalid" }

  const existing = await prisma.subscription.findFirst({
    where: { customerId, planId: plan.id, status: { in: ["PENDING_PAYMENT", "ACTIVE"] } },
    select: { reference: true, status: true },
  })
  if (existing?.status === "ACTIVE") return { error: "already" }
  if (existing) return { ok: true, reference: existing.reference, channel: parsed.data.channel }

  const created = await prisma.subscription.create({
    data: {
      reference: `S-${randomBytes(4).toString("hex").toUpperCase()}`,
      planId: plan.id,
      customerId,
      status: "PENDING_PAYMENT",
      currency: "XOF",
      remainingSessions: plan.sessionCount,
    },
    select: { reference: true },
  })
  return { ok: true, reference: created.reference, channel: parsed.data.channel }
}

async function onlineCustomer() {
  const auth = await getAuthContext()
  if (!auth) return "login" as const
  if (!auth.permissions.has("subscription.purchase")) return "forbidden" as const
  const customer = await prisma.customer.findFirst({
    where: { userId: auth.id, deletedAt: null },
    select: { id: true },
  })
  return customer?.id ?? ("invalid" as const)
}

async function deskCustomer(input: z.infer<typeof schema>) {
  const firstName = input.firstName?.trim() ?? ""
  const lastName = input.lastName?.trim() ?? ""
  const phone = input.phone?.trim() ?? ""
  const email = input.email?.trim().toLowerCase() ?? ""
  if (!firstName || !lastName || !phone) return "invalid" as const
  if (email && !z.email().safeParse(email).success) return "invalid" as const

  const existing = email
    ? await prisma.customer.findFirst({ where: { email, deletedAt: null }, select: { id: true } })
    : await prisma.customer.findFirst({ where: { phone, deletedAt: null }, select: { id: true } })
  if (existing) return existing.id

  const created = await prisma.customer.create({
    data: {
      code: `C-${randomBytes(4).toString("hex")}`,
      firstName,
      lastName,
      phone,
      email: email || null,
    },
    select: { id: true },
  })
  return created.id
}
