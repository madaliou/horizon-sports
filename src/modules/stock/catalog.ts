import { bbBeers, bbSoft, snbBeers, snbSoft } from "@/content/carte"
import { prisma } from "@/lib/prisma"

export type BottleCard = {
  name: string
  detail: string
  price: number
  supplier: "Groupe BB" | "Groupe SNB"
}

export const bottleCatalog: BottleCard[] = [
  ...bbBeers.map((item) => ({ name: item.name, detail: item.detail, price: item.price, supplier: "Groupe BB" as const })),
  ...bbSoft.map((item) => ({ name: item.name, detail: item.detail, price: item.price, supplier: "Groupe BB" as const })),
  ...snbBeers.map((item) => ({ name: item.name, detail: item.detail, price: item.price, supplier: "Groupe SNB" as const })),
  ...snbSoft.map((item) => ({ name: item.name, detail: item.detail, price: item.price, supplier: "Groupe SNB" as const })),
]

const bottleNames = new Set(bottleCatalog.map((item) => item.name))

export function isBottle(name: string) {
  return bottleNames.has(name)
}

export function bottleSku(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `b-${base}`.slice(0, 40)
}

let ready: Promise<void> | null = null

export function ensureBottleCatalog() {
  ready ??= syncBottles()
  return ready
}

async function syncBottles() {
  const category = await prisma.productCategory.upsert({
    where: { name: "Cave" },
    create: { name: "Cave", sortOrder: 0 },
    update: {},
  })
  const suppliers = new Map<string, string>()
  for (const name of ["Groupe BB", "Groupe SNB"] as const) {
    const found = await prisma.supplier.findFirst({ where: { name, deletedAt: null }, select: { id: true } })
    const supplier = found ?? (await prisma.supplier.create({ data: { name }, select: { id: true } }))
    suppliers.set(name, supplier.id)
  }
  const existing = await prisma.product.findMany({
    where: { sku: { in: bottleCatalog.map((item) => bottleSku(item.name)) } },
    select: { id: true, sku: true, salePrice: true },
  })
  const bySku = new Map(existing.map((item) => [item.sku, item]))
  const missing = bottleCatalog.filter((item) => !bySku.has(bottleSku(item.name)))
  if (missing.length > 0) {
    await prisma.product.createMany({
      data: missing.map((item) => ({
        categoryId: category.id,
        supplierId: suppliers.get(item.supplier),
        sku: bottleSku(item.name),
        name: item.name,
        description: item.detail,
        purchasePrice: 0,
        salePrice: item.price,
        quantity: 0,
        alertThreshold: 10,
      })),
    })
  }
  for (const item of bottleCatalog) {
    const current = bySku.get(bottleSku(item.name))
    if (!current || current.salePrice === item.price) continue
    await prisma.product.update({ where: { id: current.id }, data: { salePrice: item.price, description: item.detail } })
  }
}
