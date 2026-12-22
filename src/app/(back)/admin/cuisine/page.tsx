import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { toBoardTicket } from "@/components/admin/board-ticket"
import { TicketBoard } from "@/components/admin/ticket-board"
import { requirePagePermission } from "@/lib/auth/session"
import { listKitchenTickets } from "@/modules/orders/service"

export const metadata: Metadata = { title: "Cuisine" }

export default function KitchenPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <KitchenDesk />
    </Suspense>
  )
}

async function KitchenDesk() {
  await requirePagePermission("order.manage")
  const tickets = await listKitchenTickets()
  return (
    <>
      <AdminHeading
        title="Cuisine"
        lede="Le nom de la table est en grand. Seuls les plats confirmés par la caisse apparaissent ici."
      />
      <TicketBoard board="kitchen" initial={tickets.map(toBoardTicket)} />
    </>
  )
}
