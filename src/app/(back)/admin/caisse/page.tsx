import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { toBoardTicket } from "@/components/admin/board-ticket"
import { SettledFilter } from "@/components/admin/settled-filter"
import { TicketBoard } from "@/components/admin/ticket-board"
import { formatXof } from "@/lib/money"
import { requirePagePermission } from "@/lib/auth/session"
import { listBarTickets, listSettledTickets, type SettledPeriod } from "@/modules/orders/service"
import { listActiveSpots } from "@/modules/orders/spots"
import { bottleHints, caveCaption } from "@/modules/stock/service"

export const metadata: Metadata = { title: "Caisse" }

type Search = Promise<{ periode?: string; date?: string; mois?: string; annee?: string }>

export default function CashierPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <CashierDesk searchParams={searchParams} />
    </Suspense>
  )
}

async function CashierDesk({ searchParams }: { searchParams: Search }) {
  await requirePagePermission("order.manage")
  const query = await searchParams
  const period: SettledPeriod = query.periode === "mois" || query.periode === "annee" ? query.periode : "jour"
  const raw = period === "mois" ? query.mois || "" : period === "annee" ? query.annee || "" : query.date || ""
  const [tickets, settled, spots] = await Promise.all([listBarTickets(), listSettledTickets(period, raw), listActiveSpots()])
  const hints = await bottleHints(tickets.flatMap((ticket) => ticket.items.map((item) => item.name)))
  const total = settled.tickets.reduce((sum, ticket) => sum + ticket.totalAmount, 0)
  return (
    <>
      <AdminHeading
        title="Caisse"
        lede="Les commandes du menu arrivent ici. Sur place, la table vient du QR code et l’addition se règle à la fin. À distance, le client paie en ligne : la commande n’apparaît ici qu’une fois payée. Addition avant le règlement, reçu une fois encaissé."
      />
      <TicketBoard board="bar" spots={spots} initial={tickets.map((ticket) => ({ ...toBoardTicket(ticket), cave: caveCaption(ticket.items, hints) }))} />
      <section className="mt-10">
        <h2 className="font-display text-2xl text-[#1e2a4a]">Factures réglées</h2>
        <p className="mt-1 text-base text-[#1e2a4a]">{settled.label}</p>
        <SettledFilter period={period} value={settled.value} />
        <p className="mt-4 text-sm text-[#1e2a4a]">
          {settled.tickets.length} reçu{settled.tickets.length > 1 ? "s" : ""}
          <span className="ml-2 font-display text-xl tabular-nums">{formatXof(total)} F CFA</span>
        </p>
        {settled.tickets.length === 0 ? (
          <p className="mt-3 text-base text-[#1e2a4a]">Aucun reçu sur cette période.</p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {settled.tickets.map((ticket) => (
              <li key={ticket.id} className="flex items-center justify-between gap-3 rounded-2xl border-l-4 border-[#c9a44a] bg-[#fffdf8] px-4 py-3 text-sm ring-1 ring-[#1e2a4a]/10">
                <span>
                  {ticket.paidAt
                    ? new Intl.DateTimeFormat("fr-FR", period === "jour" ? { timeStyle: "short" } : { dateStyle: "short", timeStyle: "short" }).format(ticket.paidAt)
                    : ""}
                  {" · "}
                  {ticket.tableLabel ?? (ticket.remote ? "À distance" : "Sans table")}
                  {ticket.takeaway ? " · À emporter" : ""} · {ticket.reference}
                  <span className="ml-2 tabular-nums">{formatXof(ticket.totalAmount)} F CFA</span>
                </span>
                <Link href={`/admin/caisse/${ticket.reference}`} className="shrink-0 underline decoration-line underline-offset-4">
                  Reçu
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
