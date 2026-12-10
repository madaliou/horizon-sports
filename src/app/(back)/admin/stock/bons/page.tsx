import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { CaveOrders } from "@/components/admin/cave-desk"
import { requirePagePermission } from "@/lib/auth/session"
import { getCaveOrders } from "@/modules/stock/service"

export const metadata: Metadata = { title: "Bons de commande" }

export default function OrdersPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Orders />
    </Suspense>
  )
}

async function Orders() {
  await requirePagePermission("stock.manage")
  const bons = await getCaveOrders()
  return (
    <>
      <AdminHeading title="Bons de commande" lede="Tous les bons, du plus récent au plus ancien." />
      <CaveOrders bons={bons} />
    </>
  )
}
