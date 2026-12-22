import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { toBoardTicket } from "@/components/admin/board-ticket"
import { TicketBoard } from "@/components/admin/ticket-board"
import { requirePagePermission } from "@/lib/auth/session"
import { listServiceTickets } from "@/modules/orders/service"

export const metadata: Metadata = { title: "Service" }

export default function ServicePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <ServiceDesk />
    </Suspense>
  )
}

async function ServiceDesk() {
  await requirePagePermission("order.manage")
  const tickets = await listServiceTickets()
  return (
    <>
      <AdminHeading
        title="Service"
        lede="La caisse ouvre cet écran et le laisse visible. Les serveuses lisent les instructions, elles ne se connectent pas. Le nom de la table est noté à la caisse. « À apporter » veut dire que c’est prêt."
      />
      <TicketBoard board="service" initial={tickets.map(toBoardTicket)} />
    </>
  )
}
