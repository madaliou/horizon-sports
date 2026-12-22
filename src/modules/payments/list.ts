import "server-only"

import type { PaymentMethod, PaymentStatus, Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"

export const PAGE_SIZES = [10, 25, 50] as const
export const SORT_KEYS = ["date", "amount", "status", "reference"] as const
export const STATUS_FILTERS = ["PENDING", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"] as const

export type PaymentSort = (typeof SORT_KEYS)[number]
export type PaymentStatusFilter = (typeof STATUS_FILTERS)[number]

export type PaymentListQuery = {
  q: string
  page: number
  size: number
  sort: PaymentSort
  dir: "asc" | "desc"
  status: PaymentStatusFilter | ""
}

export type PaymentListRow = {
  id: string
  reference: string
  providerRef: string | null
  origin: string
  phone: string | null
  method: PaymentMethod
  status: PaymentStatus
  amount: number
  currency: string
  createdAt: string
  paidAt: string | null
  receiptHref: string | null
}

export function parsePaymentListQuery(raw: {
  q?: string
  page?: string
  taille?: string
  tri?: string
  sens?: string
  statut?: string
}): PaymentListQuery {
  const size = Number(raw.taille)
  const page = Number(raw.page)
  const status = (STATUS_FILTERS as readonly string[]).includes(raw.statut ?? "") ? (raw.statut as PaymentStatusFilter) : ""
  return {
    q: (raw.q ?? "").trim().slice(0, 100),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : PAGE_SIZES[0],
    sort: (SORT_KEYS as readonly string[]).includes(raw.tri ?? "") ? (raw.tri as PaymentSort) : "date",
    dir: raw.sens === "asc" ? "asc" : "desc",
    status,
  }
}

function paymentWhere(query: PaymentListQuery): Prisma.PaymentWhereInput {
  const phone = query.q.replace(/[\s.\-()]/g, "")
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { reference: { contains: query.q } },
            { providerRef: { contains: query.q } },
            { customer: { phone: { contains: phone || query.q } } },
            { serviceTicket: { reference: { contains: query.q } } },
            { serviceTicket: { phone: { contains: phone || query.q } } },
            { booking: { reference: { contains: query.q } } },
            { subscription: { reference: { contains: query.q } } },
            { poolEntry: { reference: { contains: query.q } } },
            { poolGroupVisit: { reference: { contains: query.q } } },
            { poolEvent: { reference: { contains: query.q } } },
          ],
        }
      : {}),
  }
}

function originOf(payment: {
  booking: { facility: { name: string } | null } | null
  subscriptionId: string | null
  poolEntryId: string | null
  poolGroupVisitId: string | null
  poolEventId: string | null
  serviceTicket: { remote: boolean } | null
}) {
  if (payment.subscriptionId) return "Salle de gym"
  if (payment.poolEntryId || payment.poolGroupVisitId || payment.poolEventId) return "Piscine"
  if (payment.booking) return payment.booking.facility?.name ?? "Terrain"
  if (payment.serviceTicket) return payment.serviceTicket.remote ? "Bar à distance" : "Bar sur place"
  return "Autre"
}

function receiptOf(payment: {
  status: PaymentStatus
  reference: string
  serviceTicket: { reference: string } | null
}) {
  if (payment.status !== "SUCCESS") return null
  if (payment.serviceTicket) return `/admin/caisse/${payment.serviceTicket.reference}`
  return `/recu?ref=${encodeURIComponent(payment.reference)}`
}

function compareRows(a: PaymentListRow, b: PaymentListRow, sort: PaymentSort, dir: "asc" | "desc") {
  const sign = dir === "asc" ? 1 : -1
  if (sort === "amount") return (a.amount - b.amount) * sign || a.id.localeCompare(b.id)
  if (sort === "status") return a.status.localeCompare(b.status) * sign || a.id.localeCompare(b.id)
  if (sort === "reference") return a.reference.localeCompare(b.reference) * sign || a.id.localeCompare(b.id)
  return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * sign || a.id.localeCompare(b.id)
}

export async function listPayments(query: PaymentListQuery) {
  const where = paymentWhere(query)
  const phone = query.q.replace(/[\s.\-()]/g, "")
  const [payments, orphans] = await Promise.all([
    prisma.payment.findMany({
      where,
      select: {
        id: true,
        reference: true,
        providerRef: true,
        method: true,
        status: true,
        amount: true,
        currency: true,
        createdAt: true,
        paidAt: true,
        subscriptionId: true,
        poolEntryId: true,
        poolGroupVisitId: true,
        poolEventId: true,
        customer: { select: { phone: true } },
        booking: { select: { facility: { select: { name: true } } } },
        serviceTicket: { select: { reference: true, phone: true, remote: true } },
      },
    }),
    prisma.serviceTicket.findMany({
      where: {
        status: "PAID",
        payments: { none: {} },
        ...(query.status && query.status !== "SUCCESS" ? { id: "__none__" } : {}),
        ...(query.q
          ? {
              OR: [{ reference: { contains: query.q } }, { phone: { contains: phone || query.q } }],
            }
          : {}),
      },
      select: {
        id: true,
        reference: true,
        phone: true,
        remote: true,
        totalAmount: true,
        createdAt: true,
        paidAt: true,
      },
    }),
  ])

  const rows: PaymentListRow[] = [
    ...payments.map((payment) => ({
      id: payment.id,
      reference: payment.reference,
      providerRef: payment.providerRef,
      origin: originOf(payment),
      phone: payment.customer?.phone ?? payment.serviceTicket?.phone ?? null,
      method: payment.method,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      createdAt: payment.createdAt.toISOString(),
      paidAt: payment.paidAt?.toISOString() ?? null,
      receiptHref: receiptOf(payment),
    })),
    ...orphans.map((ticket) => ({
      id: `ticket-${ticket.id}`,
      reference: ticket.reference,
      providerRef: null,
      origin: ticket.remote ? "Bar à distance" : "Bar sur place",
      phone: ticket.phone,
      method: (ticket.remote ? "FEDAPAY" : "CASH") as PaymentMethod,
      status: "SUCCESS" as PaymentStatus,
      amount: ticket.totalAmount,
      currency: "XOF",
      createdAt: (ticket.paidAt ?? ticket.createdAt).toISOString(),
      paidAt: ticket.paidAt?.toISOString() ?? null,
      receiptHref: `/admin/caisse/${ticket.reference}`,
    })),
  ].sort((a, b) => compareRows(a, b, query.sort, query.dir))

  const total = rows.length
  const pages = Math.max(1, Math.ceil(total / query.size))
  const page = Math.min(query.page, pages)
  return { payments: rows.slice((page - 1) * query.size, page * query.size), total, pages, page }
}
