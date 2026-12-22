import { connection } from "next/server"

import { prisma } from "@/lib/prisma"
import { settledWindow, type SettledPeriod } from "@/modules/orders/service"

export type SalesLine = {
  id: string
  label: string
  amount: number
  detail: string
}

export type SaleEntry = {
  id: string
  line: string
  at: number
  when: string
  title: string
  note: string
  amount: number
  href: string | null
}

const whenFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" })
const slotFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" })

export async function getSalesStats(period: SettledPeriod, value: string) {
  await connection()
  const window = settledWindow(period, value)
  const range = { gte: window.start, lte: window.end }
  const [facilities, payments, bookings, tickets] = await Promise.all([
    prisma.facility.findMany({
      where: { deletedAt: null },
      orderBy: [{ category: { sortOrder: "asc" } }, { createdAt: "asc" }],
      select: { id: true, code: true, name: true },
    }),
    prisma.payment.findMany({
      where: { status: "SUCCESS", paidAt: range },
      select: {
        id: true,
        amount: true,
        paidAt: true,
        subscriptionId: true,
        poolEntryId: true,
        poolGroupVisitId: true,
        poolEventId: true,
        subscription: { select: { plan: { select: { name: true } } } },
        poolEntry: { select: { reference: true, customer: { select: { firstName: true, lastName: true } } } },
        booking: { select: { id: true, facilityId: true, reference: true } },
      },
    }),
    prisma.booking.findMany({
      where: { status: { in: ["CONFIRMED", "COMPLETED"] }, startsAt: range, facilityId: { not: null } },
      select: {
        id: true,
        reference: true,
        status: true,
        startsAt: true,
        endsAt: true,
        totalAmount: true,
        facilityId: true,
        facility: { select: { name: true } },
      },
      orderBy: { startsAt: "desc" },
    }),
    prisma.serviceTicket.findMany({
      where: { status: "PAID", paidAt: range },
      select: {
        id: true,
        reference: true,
        tableLabel: true,
        remote: true,
        paidAt: true,
        items: { select: { name: true, kind: true, quantity: true, lineAmount: true } },
      },
      orderBy: { paidAt: "desc" },
    }),
  ])

  const paidOnBooking = new Map<string, number>()
  for (const payment of payments) {
    if (payment.booking) paidOnBooking.set(payment.booking.id, (paidOnBooking.get(payment.booking.id) ?? 0) + payment.amount)
  }

  const lines: SalesLine[] = []
  const entries: Array<Omit<SaleEntry, "at"> & { stamp: number }> = []
  const gymFacility = facilities.find((facility) => facility.code === "GYM")
  const gymId = "gym"
  let gym = 0
  for (const payment of payments) {
    if (!payment.subscriptionId || !payment.paidAt) continue
    gym += payment.amount
    entries.push({
      id: payment.id,
      line: gymId,
      stamp: payment.paidAt.getTime(),
      when: whenFormat.format(payment.paidAt),
      title: payment.subscription?.plan.name ?? "Abonnement",
      note: "Salle de gym",
      amount: payment.amount,
      href: null,
    })
  }
  lines.push({
    id: gymId,
    label: gymFacility?.name ?? "Salle de gym",
    amount: gym,
    detail: activityLabel(entries.filter((entry) => entry.line === gymId).length, gym, "abonnement"),
  })

  for (const facility of facilities) {
    if (facility.code === "GYM" || facility.code === "POOL" || facility.code === "RESTAURANT") continue
    const rows = bookings.filter((booking) => booking.facilityId === facility.id)
    const amount = rows.reduce((sum, booking) => sum + (paidOnBooking.get(booking.id) ?? booking.totalAmount), 0)
    lines.push({
      id: facility.id,
      label: facility.name,
      amount,
      detail: activityLabel(rows.length, amount, "réservation"),
    })
    for (const booking of rows) {
      entries.push({
        id: booking.id,
        line: facility.id,
        stamp: booking.startsAt.getTime(),
        when: whenFormat.format(booking.startsAt),
        title: booking.reference,
        note: `${slotFormat.format(booking.startsAt)} – ${slotFormat.format(booking.endsAt)} · ${booking.status === "COMPLETED" ? "Terminée" : "Confirmée"}`,
        amount: paidOnBooking.get(booking.id) ?? booking.totalAmount,
        href: null,
      })
    }
  }

  const poolId = "pool"
  const poolFacility = facilities.find((facility) => facility.code === "POOL")
  let pool = 0
  let poolCount = 0
  for (const payment of payments) {
    if (!payment.paidAt || !(payment.poolEntryId || payment.poolGroupVisitId || payment.poolEventId)) continue
    pool += payment.amount
    poolCount += 1
    const person = payment.poolEntry?.customer
    entries.push({
      id: payment.id,
      line: poolId,
      stamp: payment.paidAt.getTime(),
      when: whenFormat.format(payment.paidAt),
      title: payment.poolEntry?.reference ?? "Entrée piscine",
      note: person ? `${person.firstName} ${person.lastName}` : "Piscine",
      amount: payment.amount,
      href: null,
    })
  }
  lines.push({
    id: poolId,
    label: poolFacility?.name ?? "Piscine",
    amount: pool,
    detail: activityLabel(poolCount, pool, "entrée"),
  })

  let dishes = 0
  let drinks = 0
  let dishOrders = 0
  let drinkOrders = 0
  for (const ticket of tickets) {
    const dishLines = ticket.items.filter((item) => item.kind === "DISH")
    const drinkLines = ticket.items.filter((item) => item.kind === "DRINK")
    const dish = dishLines.reduce((sum, item) => sum + item.lineAmount, 0)
    const drink = drinkLines.reduce((sum, item) => sum + item.lineAmount, 0)
    dishes += dish
    drinks += drink
    const table = ticket.tableLabel ?? (ticket.remote ? "À distance" : "Sans table")
    const paid = ticket.paidAt ? whenFormat.format(ticket.paidAt) : ""
    if (dish > 0) {
      dishOrders += 1
      entries.push({
        id: `${ticket.id}-dish`,
        line: "restaurant",
        stamp: ticket.paidAt?.getTime() ?? 0,
        when: paid,
        title: ticket.reference,
        note: `${table} · ${dishLines.map((item) => `${item.quantity} × ${item.name}`).join(", ")}`,
        amount: dish,
        href: `/admin/caisse/${ticket.reference}`,
      })
    }
    if (drink > 0) {
      drinkOrders += 1
      entries.push({
        id: `${ticket.id}-drink`,
        line: "bar",
        stamp: ticket.paidAt?.getTime() ?? 0,
        when: paid,
        title: ticket.reference,
        note: `${table} · ${drinkLines.map((item) => `${item.quantity} × ${item.name}`).join(", ")}`,
        amount: drink,
        href: `/admin/caisse/${ticket.reference}`,
      })
    }
  }
  lines.push({ id: "restaurant", label: "Restaurant", amount: dishes, detail: activityLabel(dishOrders, dishes, "commande") })
  lines.push({ id: "bar", label: "Bar", amount: drinks, detail: activityLabel(drinkOrders, drinks, "commande") })

  const knownBooking = new Set(bookings.map((booking) => booking.id))
  let other = 0
  let otherCount = 0
  for (const payment of payments) {
    if (!payment.paidAt) continue
    if (payment.subscriptionId || payment.poolEntryId || payment.poolGroupVisitId || payment.poolEventId) continue
    if (payment.booking && knownBooking.has(payment.booking.id)) continue
    other += payment.amount
    otherCount += 1
    entries.push({
      id: payment.id,
      line: "other",
      stamp: payment.paidAt.getTime(),
      when: whenFormat.format(payment.paidAt),
      title: payment.booking?.reference ?? "Paiement",
      note: "Autre encaissement",
      amount: payment.amount,
      href: null,
    })
  }
  if (otherCount > 0) {
    lines.push({ id: "other", label: "Autres encaissements", amount: other, detail: activityLabel(otherCount, other, "paiement") })
  }

  const total = lines.reduce((sum, line) => sum + line.amount, 0)
  entries.sort((a, b) => b.stamp - a.stamp)
  return {
    label: window.label,
    value: window.value,
    total,
    lines,
    entries: entries.map(({ stamp, ...entry }) => ({ ...entry, at: stamp })),
  }
}

function activityLabel(count: number, amount: number, word: string) {
  if (count === 0 && amount === 0) return "Aucune vente"
  if (count === 0) return "Encaissé"
  return `${count} ${word}${count > 1 ? "s" : ""}`
}
