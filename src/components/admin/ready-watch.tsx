"use client"

import { useEffect, useRef, useState } from "react"

type Watched = { id: string; reference: string; tableLabel: string | null; status: string; hasFood: boolean }

export function ReadyWatch() {
  const [alerts, setAlerts] = useState<Watched[]>([])
  const seen = useRef<Map<string, string> | null>(null)

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") void Notification.requestPermission()
    let stopped = false

    async function look() {
      const response = await fetch("/api/commandes?board=bar")
      if (!response.ok || stopped) return
      const next = (await response.json()) as Watched[]
      if (!seen.current) {
        seen.current = new Map(next.map((ticket) => [ticket.id, ticket.status]))
        return
      }
      const fresh = next.filter((ticket) => ticket.hasFood && ticket.status === "READY" && seen.current?.get(ticket.id) === "IN_KITCHEN")
      for (const ticket of next) seen.current.set(ticket.id, ticket.status)
      if (fresh.length === 0) return
      setAlerts((current) => [...fresh, ...current])
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return
      for (const ticket of fresh) {
        const notice = new Notification(labelOf(ticket), { body: "Le repas est prêt." })
        window.setTimeout(() => notice.close(), 8000)
      }
    }

    void look()
    const timer = window.setInterval(() => void look(), 3000)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [])

  if (alerts.length === 0) return null
  return (
    <div className="fixed top-20 right-4 z-50 grid w-[min(100%-2rem,22rem)] gap-2 print:hidden" aria-live="polite">
      {alerts.map((ticket) => (
        <p key={ticket.id} className="flex items-start justify-between gap-3 rounded-2xl bg-[#146c3a] px-4 py-3 text-sm text-white shadow-lg">
          <span>
            {labelOf(ticket)} : le repas est prêt.
          </span>
          <button type="button" onClick={() => setAlerts((current) => current.filter((item) => item.id !== ticket.id))} className="cursor-pointer text-xs underline">
            Vu
          </button>
        </p>
      ))}
    </div>
  )
}

function labelOf(ticket: Watched) {
  return ticket.tableLabel ? `N° de table ${ticket.tableLabel}` : ticket.reference
}
