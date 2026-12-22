import "server-only"

import { prisma } from "@/lib/prisma"

export type DiningSpotOption = {
  id: string
  name: string
  nameEn: string
}

export async function listActiveSpots(): Promise<DiningSpotOption[]> {
  return prisma.diningSpot.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, nameEn: true },
  })
}

export async function listAdminSpots() {
  return prisma.diningSpot.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, nameEn: true, active: true, sortOrder: true, token: true },
  })
}

export async function spotByToken(token: string) {
  const wanted = token.trim()
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(wanted)) return null
  return prisma.diningSpot.findFirst({
    where: { token: wanted, active: true },
    select: { name: true, nameEn: true, token: true },
  })
}

export async function resolveSpotName(label: string) {
  const wanted = label.trim()
  if (!wanted) return null
  const spot = await prisma.diningSpot.findFirst({
    where: {
      active: true,
      OR: [{ name: wanted }, { nameEn: wanted }],
    },
    select: { name: true },
  })
  return spot?.name ?? null
}
