import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { CaveDesk } from "@/components/admin/cave-desk"
import { requirePagePermission } from "@/lib/auth/session"
import { getCavePage } from "@/modules/stock/service"

export const metadata: Metadata = { title: "Stock" }

export default function StockPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <ShelfPage />
    </Suspense>
  )
}

async function ShelfPage() {
  await requirePagePermission("stock.manage")
  const cave = await getCavePage()
  return (
    <>
      <AdminHeading title="Stock du bar" lede="Ce qu’il y a en ce moment, du plus faible au plus plein." />
      <CaveDesk articles={cave.articles} bons={cave.bons} moves={cave.moves} />
    </>
  )
}
