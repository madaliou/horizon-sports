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

  for (const plan of gymPlanCatalog) {
    const saved = await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        nameEn: plan.nameEn,
        description: plan.description,
        descriptionEn: plan.descriptionEn,
        price: plan.price,
        durationDays: plan.durationDays,
        sessionCount: "sessionCount" in plan ? plan.sessionCount : null,
        status: "ACTIVE",
      },
      create: {
        ...plan,
        sessionCount: "sessionCount" in plan ? plan.sessionCount : null,
        currency: "XOF",
        status: "ACTIVE",
      },
    })
    await prisma.subscriptionPlanFacility.upsert({
      where: { planId_facilityId: { planId: saved.id, facilityId: gym.id } },
      update: {},
      create: { planId: saved.id, facilityId: gym.id },
    })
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
