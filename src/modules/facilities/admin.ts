import { prisma } from "@/lib/prisma"

export const FACILITY_ORDER = ["GYM", "POOL", "FOOTBALL_LARGE", "FOOTBALL_SMALL", "TENNIS", "BASKETBALL", "RESTAURANT"]
const ORDER = FACILITY_ORDER

const DAYS = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]

export function dayName(day: number) {
  return DAYS[day] ?? "Jour"
}

export function clockLabel(value: Date) {
  const hours = value.getUTCHours().toString().padStart(2, "0")
  const minutes = value.getUTCMinutes().toString().padStart(2, "0")
  return `${hours}:${minutes}`
}

export async function listAdminFacilities() {
  const rows = await prisma.facility.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      code: true,
      slug: true,
      name: true,
      status: true,
      isPublic: true,
      bookingMode: true,
      category: { select: { name: true } },
      _count: { select: { schedules: true, priceRules: true } },
    },
  })
  return rows.sort((a, b) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code))
}

export async function getAdminFacility(slug: string) {
  return prisma.facility.findFirst({
    where: { slug, deletedAt: null },
    include: {
      category: { select: { name: true } },
      schedules: { orderBy: [{ dayOfWeek: "asc" }, { opensAt: "asc" }] },
      priceRules: { orderBy: { label: "asc" } },
    },
  })
}
