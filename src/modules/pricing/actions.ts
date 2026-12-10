"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import type { FormState } from "@/modules/facilities/actions"

const AMOUNT_ERROR = "Le montant est un nombre entier de francs, sans virgule."

// Accepte « 25000 » comme « 25 000 » (espaces ordinaires, insécables ou fines).
const amount = z
  .string()
  .transform((value) => value.replace(/[\s\u00a0\u202f]/g, ""))
  .pipe(z.string().regex(/^\d{1,9}$/, AMOUNT_ERROR))
  .transform(Number)

const rowSchema = z.object({
  id: z.string().min(1),
  amount,
  active: z.enum(["on", "off"]),
})

function refresh() {
  revalidatePath("/[lang]", "layout")
  revalidatePath("/admin/tarifs")
  revalidatePath("/admin/installations")
  revalidatePath("/admin")
}

export async function updatePriceRule(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("settings.manage")
  const parsed = rowSchema.safeParse({
    id: formData.get("id"),
    amount: formData.get("amount") ?? "",
    active: formData.get("active") ? "on" : "off",
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? AMOUNT_ERROR }

  const rule = await prisma.priceRule.findFirst({
    where: { id: parsed.data.id, facility: { deletedAt: null } },
    select: { id: true },
  })
  if (!rule) return { error: "Tarif introuvable." }

  await prisma.$transaction([
    prisma.priceRule.update({
      where: { id: rule.id },
      data: { amount: parsed.data.amount, active: parsed.data.active === "on" },
    }),
    auditWrite(auth.id, "price.update", "PriceRule", rule.id),
  ])
  refresh()
  return { ok: true }
}

export async function updateGymPlan(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("settings.manage")
  const parsed = rowSchema.safeParse({
    id: formData.get("id"),
    amount: formData.get("amount") ?? "",
    active: formData.get("active") ? "on" : "off",
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? AMOUNT_ERROR }

  const plan = await prisma.subscriptionPlan.findFirst({
    where: { id: parsed.data.id, facilities: { some: { facility: { code: "GYM" } } } },
    select: { id: true },
  })
  if (!plan) return { error: "Formule introuvable." }

  await prisma.$transaction([
    prisma.subscriptionPlan.update({
      where: { id: plan.id },
      data: { price: parsed.data.amount, status: parsed.data.active === "on" ? "ACTIVE" : "ARCHIVED" },
    }),
    auditWrite(auth.id, "price.update", "SubscriptionPlan", plan.id),
  ])
  refresh()
  return { ok: true }
}
