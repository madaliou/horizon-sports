import { randomBytes } from "node:crypto"

import type { Prisma, StockMovementType } from "@prisma/client"

import { ACTOR_SELECT, actorLabel } from "@/lib/audit"
import { prisma } from "@/lib/prisma"

import { bottleSku, ensureBottleCatalog, isBottle } from "./catalog"

export class CaveShortError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "CaveShortError"
  }
}

export type CaveArticle = {
  id: string
  name: string
  detail: string
  supplier: string
  salePrice: number
  onHand: number
  threshold: number
  tracked: boolean
  incoming: number
  toOrder: number
}

export type CaveBon = {
  id: string
  number: string
  supplier: string
  status: "DRAFT" | "SENT" | "PARTIAL" | "RECEIVED" | "CANCELLED"
  when: string
  author: string | null
  items: { id: string; productId: string; name: string; ordered: number; received: number }[]
}

export type CaveMove = {
  id: string
  when: string
  name: string
  label: string
  quantity: number
  balance: number
  detail: string | null
  author: string | null
}

export type CaveCorrection = {
  id: string
  when: string
  name: string
  before: number
  after: number
  reason: string
  author: string | null
}

const whenFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" })

const CAVE_SUPPLIERS = ["Groupe BB", "Groupe SNB"]

async function loadArticles() {
  await ensureBottleCatalog()
  const products = await prisma.product.findMany({
    where: { sku: { startsWith: "b-" }, deletedAt: null, category: { name: "Cave" } },
    orderBy: [{ supplier: { name: "asc" } }, { name: "asc" }],
    include: {
      supplier: { select: { name: true } },
      movements: { take: 1, select: { id: true } },
    },
  })
  const incoming = await incomingByProduct(products.map((product) => product.id))
  const articles: CaveArticle[] = products.map((product) => {
    const onHand = whole(product.quantity)
    const threshold = whole(product.alertThreshold)
    const onOrder = incoming.get(product.id) ?? 0
    const tracked = product.movements.length > 0
    return {
      id: product.id,
      name: product.name,
      detail: product.description ?? "",
      supplier: product.supplier?.name ?? "Sans fournisseur",
      salePrice: product.salePrice,
      onHand,
      threshold,
      tracked,
      incoming: onOrder,
      toOrder: tracked && threshold > 0 ? Math.max(0, threshold - onHand - onOrder) : 0,
    }
  })
  return articles
}

async function loadBons(status?: CaveBon["status"][]) {
  const bons = await prisma.purchaseOrder.findMany({
    where: { supplier: { name: { in: CAVE_SUPPLIERS } }, ...(status ? { status: { in: status } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      supplier: { select: { name: true } },
      createdBy: { select: ACTOR_SELECT },
      items: { include: { product: { select: { name: true } } } },
    },
  })
  return bons.map(toBon)
}

export async function getCavePage() {
  const [articles, bons, moves] = await Promise.all([
    loadArticles(),
    loadBons(["DRAFT", "SENT", "PARTIAL"]),
    getCaveJournal(12),
  ])
  return { articles, bons, moves }
}

export async function getCaveOrders() {
  return loadBons()
}

export async function getCaveCorrections() {
  const rows = await prisma.stockMovement.findMany({
    where: { referenceType: "OPENING", note: { contains: "→" }, product: { sku: { startsWith: "b-" } } },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { product: { select: { name: true } }, createdBy: { select: ACTOR_SELECT } },
  })
  return rows.flatMap((move) => {
    const correction = readCorrection(move.note)
    if (!correction) return []
    return [{
      id: move.id,
      when: whenFormat.format(move.createdAt),
      name: move.product.name,
      before: correction.before,
      after: correction.after,
      reason: correction.reason,
      author: actorLabel(move.createdBy),
    }]
  })
}

export async function getCaveJournal(take = 80) {
  const moves = await prisma.stockMovement.findMany({
    where: { product: { sku: { startsWith: "b-" } } },
    orderBy: { createdAt: "desc" },
    take,
    include: { product: { select: { name: true } }, createdBy: { select: ACTOR_SELECT } },
  })
  return moves.map(toMove)
}

export async function bottleHints(names: string[]) {
  const wanted = [...new Set(names.filter(isBottle))]
  if (wanted.length === 0) return {} as Record<string, string>
  await ensureBottleCatalog()
  const products = await prisma.product.findMany({
    where: { sku: { in: wanted.map(bottleSku) } },
    select: {
      name: true,
      quantity: true,
      movements: { take: 1, select: { id: true } },
    },
  })
  const hints: Record<string, string> = {}
  for (const product of products) hints[product.name] = product.movements.length > 0 ? `${whole(product.quantity)} en stock` : "pas inventoriée"
  return hints
}

export function caveCaption(items: { name: string; kind: string }[], hints: Record<string, string>) {
  const parts = items.filter((item) => item.kind === "DRINK" && hints[item.name]).map((item) => `${item.name} ${hints[item.name]}`)
  return parts.length > 0 ? parts.join(" · ") : null
}

export async function confirmTrackedDrinks(ticketId: string, tableLabel: string | null, hasFood: boolean, userId?: string) {
  await ensureBottleCatalog()
  const now = new Date()
  await prisma.$transaction(async (tx) => {
    const ticket = await tx.serviceTicket.findUnique({ where: { id: ticketId }, include: { items: true } })
    if (!ticket || ticket.status !== "AWAITING_BAR") return
    if (hasFood && !tableLabel && !ticket.remote) return
    const changed = await tx.serviceTicket.updateMany({
      where: { id: ticketId, status: "AWAITING_BAR" },
      data: hasFood
        ? { status: "IN_KITCHEN", acceptedAt: now, tableLabel }
        : { status: "READY", acceptedAt: now, readyAt: now, tableLabel },
    })
    if (changed.count === 0) return
    await deductDrinks(tx, ticket.id, ticket.items, userId)
  })
}

export async function cancelTrackedDrinks(ticketId: string, userId?: string) {
  const now = new Date()
  await prisma.$transaction(async (tx) => {
    const changed = await tx.serviceTicket.updateMany({
      where: { id: ticketId, status: { notIn: ["PAID", "CANCELLED"] } },
      data: { status: "CANCELLED", cancelledAt: now },
    })
    if (changed.count === 0) return
    const sales = await tx.stockMovement.findMany({
      where: { type: "SALE", referenceType: "TICKET", referenceId: ticketId },
    })
    for (const sale of sales) {
      const product = await tx.product.findUnique({ where: { id: sale.productId } })
      if (!product) continue
      const next = whole(product.quantity) + whole(sale.quantity)
      await tx.product.update({ where: { id: product.id }, data: { quantity: next } })
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "IN",
          quantity: whole(sale.quantity),
          balanceAfter: next,
          referenceType: "TICKET_BACK",
          referenceId: ticketId,
          note: "Annulation",
          createdById: userId,
        },
      })
    }
  })
}

export async function countBottle(productId: string, quantity: number, userId: string, reason = ""): Promise<{ error?: string }> {
  const motif = reason.trim()
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId }, select: { id: true, sku: true, deletedAt: true, quantity: true } })
    if (!product || product.deletedAt || !product.sku.startsWith("b-")) return { error: "Boisson introuvable." }
    const opening = await tx.stockMovement.findFirst({ where: { productId, referenceType: "OPENING" }, select: { id: true } })
    const previous = whole(product.quantity)
    let note = "Inventaire"
    if (opening) {
      if (motif.length < 3) return { error: "Indique le motif de la correction." }
      note = `${previous}→${quantity} · ${motif.slice(0, 180)}`
    }
    await tx.product.update({ where: { id: productId }, data: { quantity } })
    await tx.stockMovement.create({
      data: {
        productId,
        type: "ADJUSTMENT",
        quantity,
        balanceAfter: quantity,
        referenceType: "OPENING",
        referenceId: randomBytes(8).toString("hex"),
        note,
        createdById: userId,
      },
    })
    return {}
  })
}

// Première prise d'inventaire de plusieurs boissons d'un coup (tout ou rien).
// Une boisson déjà inventoriée n'est jamais écrasée : une correction demande un motif.
export async function countBottles(
  entries: { id: string; quantity: number }[],
  userId: string,
): Promise<{ counted: string[]; skipped: string[] }> {
  const wanted = new Map(entries.map((entry) => [entry.id, entry.quantity]))
  return prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: [...wanted.keys()] }, sku: { startsWith: "b-" }, deletedAt: null },
      select: { id: true, name: true, movements: { where: { referenceType: "OPENING" }, take: 1, select: { id: true } } },
    })
    const counted: string[] = []
    const skipped: string[] = []
    for (const product of products) {
      if (product.movements.length > 0) {
        skipped.push(product.name)
        continue
      }
      const quantity = wanted.get(product.id) ?? 0
      await tx.product.update({ where: { id: product.id }, data: { quantity } })
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "ADJUSTMENT",
          quantity,
          balanceAfter: quantity,
          referenceType: "OPENING",
          referenceId: randomBytes(8).toString("hex"),
          note: "Inventaire",
          createdById: userId,
        },
      })
      counted.push(product.id)
    }
    return { counted, skipped }
  })
}

export async function setBottleThreshold(productId: string, threshold: number) {
  await prisma.product.updateMany({ where: { id: productId, sku: { startsWith: "b-" }, deletedAt: null }, data: { alertThreshold: threshold } })
}

export async function saveBon(lines: { productId: string; quantity: number }[], userId: string) {
  if (lines.length === 0) return [] as string[]
  const products = await prisma.product.findMany({
    where: { id: { in: lines.map((line) => line.productId) }, sku: { startsWith: "b-" }, supplierId: { not: null } },
    select: { id: true, supplierId: true, purchasePrice: true },
  })
  const qty = new Map(lines.map((line) => [line.productId, line.quantity]))
  const bySupplier = new Map<string, typeof products>()
  for (const product of products) {
    if (!product.supplierId || (qty.get(product.id) ?? 0) <= 0) continue
    const group = bySupplier.get(product.supplierId) ?? []
    group.push(product)
    bySupplier.set(product.supplierId, group)
  }
  const saved: string[] = []
  for (const [supplierId, group] of bySupplier) {
    const existing = await prisma.purchaseOrder.findFirst({ where: { supplierId, status: "DRAFT" }, select: { id: true } })
    const order =
      existing ??
      (await prisma.purchaseOrder.create({
        data: { supplierId, number: await nextBonNumber(), createdById: userId, status: "DRAFT" },
        select: { id: true },
      }))
    await prisma.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: order.id } })
    let total = 0
    for (const product of group) {
      const quantity = qty.get(product.id) ?? 0
      const lineAmount = quantity * product.purchasePrice
      total += lineAmount
      await prisma.purchaseOrderItem.create({
        data: {
          purchaseOrderId: order.id,
          productId: product.id,
          quantityOrdered: quantity,
          unitAmount: product.purchasePrice,
          lineAmount,
        },
      })
    }
    await prisma.purchaseOrder.update({ where: { id: order.id }, data: { totalAmount: total } })
    saved.push(order.id)
  }
  return saved
}

export async function markBonSent(orderId: string) {
  const changed = await prisma.purchaseOrder.updateMany({ where: { id: orderId, status: "DRAFT" }, data: { status: "SENT", orderedAt: new Date() } })
  return changed.count > 0
}

export async function receiveBon(
  orderId: string,
  lines: { itemId: string; quantity: number }[],
  userId: string,
): Promise<{ error?: string; received?: { productId: string; onHand: number }[] }> {
  const posted = new Map(lines.map((line) => [line.itemId, line.quantity]))
  if (posted.size === 0) return { error: "Indique la quantité reçue." }
  return prisma.$transaction(async (tx) => {
    const order = await tx.purchaseOrder.findUnique({ where: { id: orderId }, include: { items: true } })
    if (!order || (order.status !== "DRAFT" && order.status !== "SENT" && order.status !== "PARTIAL")) return { error: "Ce bon n'est plus à recevoir." }
    const received: { productId: string; onHand: number }[] = []
    for (const item of order.items) {
      const asked = posted.get(item.id)
      if (asked === undefined) continue
      const room = whole(item.quantityOrdered) - whole(item.quantityReceived)
      const got = Math.max(0, Math.min(room, asked))
      if (got === 0) continue
      const product = await tx.product.findUnique({ where: { id: item.productId } })
      if (!product) continue
      const next = whole(product.quantity) + got
      await tx.product.update({ where: { id: product.id }, data: { quantity: next } })
      await tx.purchaseOrderItem.update({ where: { id: item.id }, data: { quantityReceived: whole(item.quantityReceived) + got } })
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "PURCHASE",
          quantity: got,
          balanceAfter: next,
          referenceType: "BON",
          referenceId: randomBytes(16).toString("hex"),
          note: order.number,
          createdById: userId,
        },
      })
      received.push({ productId: product.id, onHand: next })
    }
    if (received.length === 0) return { error: "Indique la quantité reçue." }
    const fresh = await tx.purchaseOrderItem.findMany({ where: { purchaseOrderId: order.id } })
    const complete = fresh.every((item) => whole(item.quantityReceived) >= whole(item.quantityOrdered))
    const started = fresh.some((item) => whole(item.quantityReceived) > 0)
    await tx.purchaseOrder.update({
      where: { id: order.id },
      data: complete ? { status: "RECEIVED", receivedAt: new Date() } : started ? { status: "PARTIAL" } : {},
    })
    return { received }
  })
}

async function deductDrinks(tx: Prisma.TransactionClient, ticketId: string, items: { name: string; kind: string; quantity: number }[], userId?: string) {
  const wanted = new Map<string, number>()
  for (const item of items) {
    if (item.kind !== "DRINK" || !isBottle(item.name)) continue
    wanted.set(item.name, (wanted.get(item.name) ?? 0) + item.quantity)
  }
  if (wanted.size === 0) return
  const products = await tx.product.findMany({
    where: { name: { in: [...wanted.keys()] }, sku: { startsWith: "b-" } },
    include: { movements: { take: 1, select: { id: true } } },
  })
  const short: string[] = []
  const taken: { id: string; name: string; need: number; onHand: number }[] = []
  for (const product of products) {
    if (product.movements.length === 0) continue
    const need = wanted.get(product.name) ?? 0
    const onHand = whole(product.quantity)
    if (onHand < need) short.push(`${product.name} : il en reste ${onHand}, la commande en demande ${need}`)
    else taken.push({ id: product.id, name: product.name, need, onHand })
  }
  if (short.length > 0) throw new CaveShortError(short.join(" · "))
  for (const line of taken) {
    const next = line.onHand - line.need
    await tx.product.update({ where: { id: line.id }, data: { quantity: next } })
    await tx.stockMovement.create({
      data: {
        productId: line.id,
        type: "SALE",
        quantity: line.need,
        balanceAfter: next,
        referenceType: "TICKET",
        referenceId: ticketId,
        note: "Vente",
        createdById: userId,
      },
    })
  }
}

async function incomingByProduct(productIds: string[]) {
  const items = await prisma.purchaseOrderItem.findMany({
    where: { productId: { in: productIds }, purchaseOrder: { status: { in: ["DRAFT", "SENT", "PARTIAL"] } } },
    select: { productId: true, quantityOrdered: true, quantityReceived: true },
  })
  const totals = new Map<string, number>()
  for (const item of items) {
    const left = Math.max(0, whole(item.quantityOrdered) - whole(item.quantityReceived))
    totals.set(item.productId, (totals.get(item.productId) ?? 0) + left)
  }
  return totals
}

function toBon(order: {
  id: string
  number: string
  status: CaveBon["status"]
  createdAt: Date
  supplier: { name: string }
  createdBy: { username: string | null; email: string | null; employee: { firstName: string; lastName: string } | null } | null
  items: { id: string; productId: string; quantityOrdered: Prisma.Decimal; quantityReceived: Prisma.Decimal; product: { name: string } }[]
}): CaveBon {
  return {
    id: order.id,
    number: order.number,
    supplier: order.supplier.name,
    status: order.status,
    when: whenFormat.format(order.createdAt),
    author: actorLabel(order.createdBy),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      ordered: whole(item.quantityOrdered),
      received: whole(item.quantityReceived),
    })),
  }
}

function readCorrection(note: string | null): { before: number; after: number; reason: string } | null {
  if (!note) return null
  const match = /^(\d+)→(\d+) · ([\s\S]+)$/.exec(note)
  if (!match) return null
  return { before: Number(match[1]), after: Number(match[2]), reason: match[3] }
}

function publicNote(note: string | null) {
  if (!note || note === "Inventaire" || note === "Vente" || note === "Annulation") return null
  return note
}

function toMove(move: {
  id: string
  createdAt: Date
  type: StockMovementType
  referenceType: string
  quantity: Prisma.Decimal
  balanceAfter: Prisma.Decimal
  note: string | null
  product: { name: string }
  createdBy: { username: string | null; email: string | null; employee: { firstName: string; lastName: string } | null } | null
}): CaveMove {
  const correction = readCorrection(move.note)
  return {
    id: move.id,
    when: whenFormat.format(move.createdAt),
    name: move.product.name,
    label: correction ? "Correction" : moveLabel(move.type, move.referenceType),
    quantity: whole(move.quantity),
    balance: whole(move.balanceAfter),
    detail: correction ? `${correction.before} → ${correction.after} · ${correction.reason}` : publicNote(move.note),
    author: actorLabel(move.createdBy),
  }
}

function moveLabel(type: StockMovementType, referenceType: string) {
  if (referenceType === "OPENING") return "Inventaire"
  if (referenceType === "TICKET_BACK") return "Annulation"
  if (type === "SALE") return "Vente"
  if (type === "PURCHASE") return "Entrée"
  return "Mouvement"
}

function whole(value: Prisma.Decimal | number) {
  return Math.round(Number(value))
}

async function nextBonNumber() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const number = `BC-${randomBytes(3).toString("hex").toUpperCase()}`
    const existing = await prisma.purchaseOrder.findUnique({ where: { number }, select: { id: true } })
    if (!existing) return number
  }
  return `BC-${randomBytes(4).toString("hex").toUpperCase()}`
}
