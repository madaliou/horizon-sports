import "server-only"

import { connection } from "next/server"

import { gymPlanCatalog } from "../../../prisma/catalog"
import { pick, type Locale } from "@/i18n/config"
import { prisma } from "@/lib/prisma"

export type GymPlan = {
  id: string
  code: string
  name: string
  description: string | null
  price: number
  durationDays: number
  sessionCount: number | null
}

export async function listGymPlans(lang: Locale): Promise<GymPlan[]> {
  await connection()
  const gym = await prisma.facility.findFirst({ where: { code: "GYM", deletedAt: null }, select: { id: true } })
  if (!gym) return []

  // Une formule absente est créée avec le catalogue de départ. Une formule déjà en base n'est jamais modifiée :
  // son prix, son texte et son statut se changent dans la table SubscriptionPlan.
  const known = new Set(
    (await prisma.subscriptionPlan.findMany({ select: { code: true } })).map((plan) => plan.code),
  )
  for (const plan of gymPlanCatalog) {
    if (known.has(plan.code)) continue
    const saved = await prisma.subscriptionPlan.create({
      data: {
        ...plan,
        sessionCount: "sessionCount" in plan ? plan.sessionCount : null,
        currency: "XOF",
        status: "ACTIVE",
      },
    })
    await prisma.subscriptionPlanFacility.create({ data: { planId: saved.id, facilityId: gym.id } })
  }

  const rows = await prisma.subscriptionPlan.findMany({
    where: { status: "ACTIVE", facilities: { some: { facilityId: gym.id } } },
    orderBy: { price: "asc" },
  })
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: pick(lang, row.name, row.nameEn),
    description: pick(lang, row.description, row.descriptionEn),
    price: row.price,
    durationDays: row.durationDays,
    sessionCount: row.sessionCount,
  }))
}
