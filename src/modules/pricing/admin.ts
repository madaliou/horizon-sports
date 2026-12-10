import { FACILITY_ORDER } from "@/modules/facilities/admin"
import { prisma } from "@/lib/prisma"

const POOL_ORDER = ["ADULT", "CHILD", "GROUP", "EVENT"]

export type PriceLine = {
  id: string
  label: string
  detail: string | null
  amount: number
  active: boolean
}

export type PitchPricing = {
  id: string
  slug: string
  name: string
  lines: PriceLine[]
  activeCount: number
}

export type PlanLine = {
  id: string
  name: string
  detail: string
  price: number
  active: boolean
}

export async function getPricingOverview() {
  const [facilities, plans] = await Promise.all([
    prisma.facility.findMany({
      where: { deletedAt: null, OR: [{ bookingMode: "EXCLUSIVE" }, { code: "POOL" }] },
      select: {
        id: true,
        code: true,
        slug: true,
        name: true,
        bookingMode: true,
        priceRules: {
          orderBy: [{ amount: "asc" }, { label: "asc" }],
          select: { id: true, code: true, label: true, labelEn: true, amount: true, active: true },
        },
      },
    }),
    prisma.subscriptionPlan.findMany({
      where: { facilities: { some: { facility: { code: "GYM" } } } },
      orderBy: [{ price: "asc" }],
      select: { id: true, name: true, price: true, durationDays: true, sessionCount: true, status: true },
    }),
  ])

  const ordered = [...facilities].sort((a, b) => FACILITY_ORDER.indexOf(a.code) - FACILITY_ORDER.indexOf(b.code))

  const pitches: PitchPricing[] = ordered
    .filter((facility) => facility.bookingMode === "EXCLUSIVE")
    .map((facility) => ({
      id: facility.id,
      slug: facility.slug,
      name: facility.name,
      lines: facility.priceRules.map((rule) => ({
        id: rule.id,
        label: rule.label,
        detail: rule.labelEn,
        amount: rule.amount,
        active: rule.active,
      })),
      activeCount: facility.priceRules.filter((rule) => rule.active).length,
    }))

  const pool = ordered.find((facility) => facility.code === "POOL")
  const poolLines: PriceLine[] = pool
    ? [...pool.priceRules]
        .sort((a, b) => rank(a.code) - rank(b.code) || a.amount - b.amount)
        .map((rule) => ({ id: rule.id, label: rule.label, detail: rule.labelEn, amount: rule.amount, active: rule.active }))
    : []

  const gymPlans: PlanLine[] = plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    detail: plan.sessionCount === 1 ? "1 séance" : `${plan.durationDays} jours`,
    price: plan.price,
    active: plan.status === "ACTIVE",
  }))

  return { pitches, poolSlug: pool?.slug ?? null, poolLines, gymPlans }
}

function rank(code: string | null) {
  const index = code ? POOL_ORDER.indexOf(code) : -1
  return index === -1 ? POOL_ORDER.length : index
}
