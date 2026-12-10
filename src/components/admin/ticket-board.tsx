"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"

import { formatXof } from "@/lib/money"
import { moveTicket, moveTicketResult } from "@/modules/orders/actions"

import { type BoardTicket } from "./board-ticket"

export type { BoardTicket } from "./board-ticket"
export { toBoardTicket } from "./board-ticket"

const SERVICE_STATUS: Record<BoardTicket["status"], string> = {
  AWAITING_BAR: "Pas encore en cuisine",
  IN_KITCHEN: "En cuisine",
  READY: "À apporter",
  PAID: "Encaissée",
  CANCELLED: "Annulée",
}

const STATUS: Record<BoardTicket["status"], string> = {
  AWAITING_BAR: "À confirmer",
  IN_KITCHEN: "En cuisine",
  READY: "Prête",
  PAID: "Encaissée",
  CANCELLED: "Annulée",
}

export function TicketBoard({ board, initial }: { board: "bar" | "kitchen" | "service"; initial: BoardTicket[] }) {
  const [tickets, setTickets] = useState(initial)

  useEffect(() => {
    const timer = window.setInterval(async () => {
      const response = await fetch(`/api/commandes?board=${board}`)
      if (!response.ok) return
      setTickets((await response.json()) as BoardTicket[])
    }, 3000)
    return () => window.clearInterval(timer)
  }, [board])

  if (tickets.length === 0) {
    const empty = board === "kitchen" ? "Aucun plat en attente." : board === "service" ? "Aucune table à servir." : "Aucune commande en attente."
    return <p className="text-muted">{empty}</p>
  }

  return (
    <ul className={board === "bar" ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5" : "grid gap-4 lg:grid-cols-2"}>
      {tickets.map((ticket) => (
        <li key={ticket.id} className={`overflow-hidden rounded-2xl bg-[#fffdf8] ring-1 ${board === "bar" && ticket.status === "READY" && ticket.hasFood ? "ring-[#1f8a4c]" : "ring-[#1e2a4a]/10"}`}>
          <span className={`block h-1 ${board === "bar" && ticket.status === "READY" && ticket.hasFood ? "bg-[#1f8a4c]" : "bg-[#c9a44a]"}`} />
          <div className={board === "bar" ? "px-3 py-3" : "px-5 py-4"}>
          <div className={board === "bar" ? "grid gap-1" : "flex items-start justify-between gap-2"}>
            <h2 className={`flex items-center gap-2 font-display text-[#1e2a4a] ${board === "bar" ? "text-lg leading-tight" : "text-3xl"}`}>
              {ticket.tableLabel ? `N° de table ${ticket.tableLabel}` : board === "bar" ? ticket.reference : "Sans n° de table"}
              {board === "bar" && ticket.status === "READY" && ticket.hasFood ? <ReadyMark /> : null}
            </h2>
            <span className={`text-muted ${board === "bar" ? "text-xs" : "shrink-0 text-right text-sm"}`}>{board === "service" ? SERVICE_STATUS[ticket.status] : STATUS[ticket.status]}</span>
          </div>
          <p className="mt-1 text-sm">{board === "bar" && ticket.tableLabel ? ticket.reference : board !== "bar" ? ticket.reference : null}</p>
          {ticket.note ? <p className="mt-1 text-sm text-muted">{ticket.note}</p> : null}
          <ul className={board === "bar" ? "mt-2" : "mt-3"}>
            {ticket.items.map((item) => (
              <li key={item.name} className={`flex justify-between gap-2 border-t border-line ${board === "bar" ? "py-1.5 text-xs" : "py-2 text-sm"}`}>
                <span>
                  {item.quantity} × {item.name}
                </span>
                {board === "bar" ? <span className="tabular-nums">{formatXof(item.lineAmount)}</span> : null}
              </li>
            ))}
          </ul>
          {board === "bar" ? (
            <p className="mt-2 text-right font-display text-lg tabular-nums">{formatXof(ticket.totalAmount)} F CFA</p>
          ) : null}
          {board === "bar" && ticket.cave ? <p className="mt-1 text-[11px] leading-snug text-[#6b645c]">Stock · {ticket.cave}</p> : null}
          {board === "service" ? null : (
            <div className={board === "bar" ? "mt-2 flex flex-wrap items-center gap-1.5" : "mt-4 flex flex-wrap items-center gap-2"}>
              {board === "bar" && ticket.status === "AWAITING_BAR" ? (
                <BarForm>
                  <input type="hidden" name="id" value={ticket.id} />
                  <input type="hidden" name="action" value="confirm" />
                  {ticket.hasFood ? (
                    <input name="table" required defaultValue={ticket.tableLabel ?? ""} maxLength={40} placeholder="N° de table" aria-label="Numéro de table" className="h-7 basis-full rounded-lg border border-line px-2 text-xs" />
                  ) : null}
                  <button type="submit" className="h-7 cursor-pointer whitespace-nowrap rounded-full bg-[#1e2a4a] px-3 text-xs text-[#f6edd0]">
                    {ticket.hasFood ? "Envoyer en cuisine" : "Le client est là"}
                  </button>
                </BarForm>
              ) : null}
              {board === "kitchen" && ticket.status === "IN_KITCHEN" ? <Action id={ticket.id} action="ready" label="Prêt" /> : null}
              {board === "bar" ? (
                <Link href={`/admin/caisse/${ticket.reference}`} target="_blank" className="inline-flex h-7 items-center justify-center whitespace-nowrap rounded-full border border-line px-3 text-xs">
                  Addition
                </Link>
              ) : null}
              {board === "bar" && (ticket.status === "IN_KITCHEN" || ticket.status === "READY") ? <Action id={ticket.id} action="pay" label="Encaissé au bar" compact /> : null}
              {ticket.status !== "PAID" && ticket.status !== "CANCELLED" ? (
                board === "bar" ? (
                  <BarForm>
                    <input type="hidden" name="id" value={ticket.id} />
                    <input type="hidden" name="action" value="cancel" />
                    <button type="submit" className="h-7 cursor-pointer whitespace-nowrap rounded-full px-3 text-xs text-[#1e2a4a] ring-1 ring-[#1e2a4a]/20">
                      Annuler
                    </button>
                  </BarForm>
                ) : (
                  <Action id={ticket.id} action="cancel" label="Annuler" quiet />
                )
              ) : null}
            </div>
          )}
          </div>
        </li>
      ))}
    </ul>
  )
}

function BarForm({ children }: { children: ReactNode }) {
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      className="contents"
      action={async (formData) => {
        const result = await moveTicketResult(formData)
        setError(result?.error ?? null)
      }}
    >
      {children}
      {error ? <p className="basis-full text-[11px] leading-snug text-[#8c3a32]">{error}</p> : null}
    </form>
  )
}

function ReadyMark() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#1f8a4c] text-white" aria-label="Prêt">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M3.5 8.2 6.4 11l6.1-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

function Action({ id, action, label, quiet = false, compact = false }: { id: string; action: string; label: string; quiet?: boolean; compact?: boolean }) {
  const size = compact ? "h-7 whitespace-nowrap px-3 text-xs" : "h-9 px-3 text-sm"
  return (
    <form action={moveTicket} className={compact ? "contents" : undefined}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button
        type="submit"
        className={quiet ? `${size} cursor-pointer rounded-full border border-[#1e2a4a]/20 text-[#1e2a4a]` : `${size} cursor-pointer rounded-full bg-[#1e2a4a] text-[#f6edd0]`}
      >
        {label}
      </button>
    </form>
  )
}
