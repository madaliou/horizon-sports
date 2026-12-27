import "server-only"

import { randomBytes, randomInt } from "node:crypto"
import { connection } from "next/server"

import type { ServiceItemKind, ServiceTicketStatus } from "@prisma/client"
import { z } from "zod"

import { parsePhone } from "@/lib/phone"
import { quoteMenuItem } from "@/modules/menu/board"
import { prisma } from "@/lib/prisma"
import { cancelTrackedDrinks, confirmTrackedDrinks } from "@/modules/stock/service"

import { fedapayMode } from "@/modules/payments/fedapay"

import { openRemotePayment } from "./remote-payment"
import { resolveSpotName, spotByToken } from "./spots"

const CODE_KEY = "bar.orderCode"

const lineSchema = z.object({
  name: z.string().trim().min(1).max(180),
  quantity: z.number().int().min(1).max(12),
})

const orderSchema = z.object({
  tableToken: z.string().trim().max(32).optional().default(""),
  phone: z.string().trim().max(32).optional().default(""),
  country: z.string().trim().optional().transform((value) => (value && value.length === 2 ? value : undefined)),
  locale: z.enum(["fr", "en"]).optional().default("fr"),
  note: z.string().trim().max(255).optional().default(""),
  takeaway: z.boolean().optional().default(false),
  items: z.array(lineSchema).min(1).max(20),
})

export type PlaceOrderInput = z.input<typeof orderSchema>

export type PlaceOrderResult =
  | { ok: true; reference: string; payUrl?: string }
  | { ok: false; error: "empty" | "busy" | "invalid" | "table" | "phone" | "payment" | "unavailable" }

export async function placeServiceOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const parsed = orderSchema.safeParse(input)
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0]
    if (field === "items") return { ok: false, error: "empty" }
    return { ok: false, error: "invalid" }
  }

  const since = new Date(Date.now() - 2 * 60 * 1000)
  const recent = await prisma.serviceTicket.count({ where: { createdAt: { gte: since } } })
  if (recent >= 25) return { ok: false, error: "busy" }

  const lines = new Map<string, { name: string; kind: ServiceItemKind; quantity: number; unitAmount: number }>()
  for (const line of parsed.data.items) {
    const quoted = await quoteMenuItem(line.name)
    if (!quoted) return { ok: false, error: "invalid" }
    const current = lines.get(quoted.name)
    const quantity = (current?.quantity ?? 0) + line.quantity
    if (quantity > 12) return { ok: false, error: "invalid" }
    lines.set(quoted.name, { name: quoted.name, kind: quoted.kind, quantity, unitAmount: quoted.price })
  }

  const items = [...lines.values()]
  const totalAmount = items.reduce((sum, item) => sum + item.unitAmount * item.quantity, 0)
  const hasFood = items.some((item) => item.kind === "DISH")
  const spot = parsed.data.tableToken ? await spotByToken(parsed.data.tableToken) : null
  if (parsed.data.tableToken && !spot) return { ok: false, error: "table" }
  const remote = !spot
  if (remote && fedapayMode() !== "fedapay") return { ok: false, error: "unavailable" }
  const parsedPhone = remote ? parsePhone(parsed.data.phone, parsed.data.country) : null
  if (remote && !parsedPhone) return { ok: false, error: "phone" }
  const phone = parsedPhone?.e164 ?? null
  if (phone) {
    const waiting = await prisma.serviceTicket.count({
      where: { phone, status: "AWAITING_PAYMENT", createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
    })
    if (waiting >= 2) return { ok: false, error: "busy" }
  }
  const reference = await nextReference()

  const ticket = await prisma.serviceTicket.create({
    select: { id: true },
    data: {
      reference,
      guestName: spot?.name ?? "À distance",
      tableLabel: spot?.name ?? null,
      remote,
      phone,
      takeaway: parsed.data.takeaway,
      ...(remote ? { status: "AWAITING_PAYMENT" as const } : {}),
      note: parsed.data.note || null,
      totalAmount,
      hasFood,
      items: {
        create: items.map((item) => ({
          name: item.name,
          kind: item.kind,
          quantity: item.quantity,
          unitAmount: item.unitAmount,
          lineAmount: item.unitAmount * item.quantity,
        })),
      },
    },
  })

  if (!parsedPhone) return { ok: true, reference }
  const payment = await openRemotePayment({
    id: ticket.id,
    reference,
    totalAmount,
    phone: parsedPhone.e164,
    national: parsedPhone.national,
    country: parsedPhone.iso,
    locale: parsed.data.locale,
  })
  if (!payment.ok) return { ok: false, error: "payment" }
  return { ok: true, reference, payUrl: payment.payUrl }
}

export async function currentBarCode(): Promise<string> {
  const row = await prisma.setting.findUnique({ where: { key: CODE_KEY } })
  if (typeof row?.value === "string" && row.value.length >= 4) return row.value
  const code = String(randomInt(1000, 10000))
  await prisma.setting.upsert({
    where: { key: CODE_KEY },
    create: { key: CODE_KEY, value: code, description: "Code affiché au bar pour envoyer une commande." },
    update: { value: code },
  })
  return code
}

export async function replaceBarCode(next: string): Promise<string> {
  const code = next.trim().toUpperCase()
  await prisma.setting.upsert({
    where: { key: CODE_KEY },
    create: { key: CODE_KEY, value: code, description: "Code affiché au bar pour envoyer une commande." },
    update: { value: code },
  })
  return code
}

const openStatuses: ServiceTicketStatus[] = ["AWAITING_BAR", "IN_KITCHEN", "READY"]

export async function getServiceSlip(reference: string) {
  return prisma.serviceTicket.findUnique({
    where: { reference },
    include: { items: { orderBy: { name: "asc" } } },
  })
}

export type SettledPeriod = "jour" | "mois" | "annee"

export function settledWindow(period: SettledPeriod, value: string) {
  const now = new Date()
  if (period === "mois") {
    const match = /^(\d{4})-(\d{2})$/.exec(value)
    const year = match ? Number(match[1]) : now.getFullYear()
    const month = match ? Number(match[2]) - 1 : now.getMonth()
    const start = new Date(year, month, 1, 0, 0, 0, 0)
    const end = new Date(year, month + 1, 0, 23, 59, 59, 999)
    const label = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(start)
    return { start, end, label, value: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}` }
  }
  if (period === "annee") {
    const match = /^(\d{4})$/.exec(value)
    const year = match ? Number(match[1]) : now.getFullYear()
    const start = new Date(year, 0, 1, 0, 0, 0, 0)
    const end = new Date(year, 11, 31, 23, 59, 59, 999)
    return { start, end, label: String(start.getFullYear()), value: String(start.getFullYear()) }
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const year = match ? Number(match[1]) : now.getFullYear()
  const month = match ? Number(match[2]) - 1 : now.getMonth()
  const day = match ? Number(match[3]) : now.getDate()
  const start = new Date(year, month, day, 0, 0, 0, 0)
  const end = new Date(year, month, day, 23, 59, 59, 999)
  const label = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(start)
  const iso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`
  return { start, end, label, value: iso }
}

export async function listSettledTickets(period: SettledPeriod, value: string) {
  await connection()
  const window = settledWindow(period, value)
  const tickets = await prisma.serviceTicket.findMany({
    where: { status: "PAID", paidAt: { gte: window.start, lte: window.end } },
    orderBy: { paidAt: "desc" },
    take: 400,
  })
  return { ...window, tickets }
}

export async function listBarTickets() {
  return prisma.serviceTicket.findMany({
    where: { status: { in: openStatuses } },
    orderBy: { createdAt: "asc" },
    include: { items: { orderBy: { name: "asc" } } },
    take: 40,
  })
}

export async function listKitchenTickets() {
  const tickets = await prisma.serviceTicket.findMany({
    where: { status: "IN_KITCHEN", hasFood: true },
    orderBy: { acceptedAt: "asc" },
    include: { items: { where: { kind: "DISH" }, orderBy: { name: "asc" } } },
    take: 40,
  })
  return tickets
}

const serviceRank: Record<ServiceTicketStatus, number> = {
  READY: 0,
  IN_KITCHEN: 1,
  AWAITING_BAR: 2,
  AWAITING_PAYMENT: 3,
  PAID: 4,
  CANCELLED: 5,
}

export async function listServiceTickets() {
  const tickets = await prisma.serviceTicket.findMany({
    where: {
      status: { in: ["IN_KITCHEN", "READY"] },
    },
    orderBy: { createdAt: "asc" },
    include: { items: { orderBy: { name: "asc" } } },
    take: 40,
  })
  return tickets.sort((a, b) => serviceRank[a.status] - serviceRank[b.status] || a.createdAt.getTime() - b.createdAt.getTime())
}

export async function assignTable(id: string, tableLabel: string) {
  const label = await resolveSpotName(tableLabel)
  if (!label) return
  const ticket = await prisma.serviceTicket.findUnique({ where: { id } })
  if (!ticket || ticket.status === "PAID" || ticket.status === "CANCELLED") return
  await prisma.serviceTicket.update({ where: { id }, data: { tableLabel: label } })
}

export async function advanceTicket(id: string, action: "confirm" | "ready" | "pay" | "cancel", tableLabel?: string, userId?: string) {
  const ticket = await prisma.serviceTicket.findUnique({ where: { id } })
  if (!ticket) return
  const now = new Date()
  const chosen = tableLabel?.trim() ? await resolveSpotName(tableLabel) : null
  const nextTable = chosen || ticket.tableLabel
  if (action === "cancel" && ticket.status !== "PAID" && ticket.status !== "CANCELLED") {
    await cancelTrackedDrinks(id, userId)
    return
  }
  if (action === "confirm" && ticket.status === "AWAITING_BAR") {
    if (ticket.remote && !ticket.prepaidAt) return
    if (ticket.hasFood && !nextTable && !ticket.remote) return
    await confirmTrackedDrinks(id, nextTable, ticket.hasFood, userId)
    return
  }
  if (action === "ready" && ticket.status === "IN_KITCHEN") {
    await prisma.serviceTicket.update({ where: { id }, data: { status: "READY", readyAt: now } })
    return
  }
  if (action === "pay" && (ticket.status === "IN_KITCHEN" || ticket.status === "READY")) {
    await prisma.$transaction(async (tx) => {
      const current = await tx.serviceTicket.findUnique({ where: { id } })
      if (!current || (current.status !== "IN_KITCHEN" && current.status !== "READY")) return
      const paidAt = current.prepaidAt ?? now
      await tx.serviceTicket.update({ where: { id }, data: { status: "PAID", paidAt } })
      if (current.prepaidAt) return
      const already = await tx.payment.findFirst({
        where: { serviceTicketId: id, status: "SUCCESS" },
        select: { id: true },
      })
      if (already) return
      const payment = await tx.payment.create({
        data: {
          reference: current.reference,
          serviceTicketId: current.id,
          recordedById: userId ?? null,
          method: "CASH",
          status: "SUCCESS",
          currency: "XOF",
          amount: current.totalAmount,
          paidAt,
        },
        select: { id: true },
      })
      await tx.paymentAttempt.create({
        data: { paymentId: payment.id, status: "SUCCESS", detail: "Encaissé au bar" },
      })
      const receipt = await tx.receipt.findUnique({ where: { paymentId: payment.id }, select: { id: true } })
      if (!receipt) await tx.receipt.create({ data: { number: current.reference, paymentId: payment.id } })
    })
    return ticket.reference
  }
}

async function nextReference() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = `CMD-${randomBytes(3).toString("hex").toUpperCase()}`
    const existing = await prisma.serviceTicket.findUnique({ where: { reference }, select: { id: true } })
    if (!existing) return reference
  }
  return `CMD-${randomBytes(4).toString("hex").toUpperCase()}`
}
