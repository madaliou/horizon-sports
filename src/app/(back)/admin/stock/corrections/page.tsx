import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { CaveCorrections } from "@/components/admin/cave-desk"
import { requirePagePermission } from "@/lib/auth/session"
import { getCaveCorrections } from "@/modules/stock/service"

export const metadata: Metadata = { title: "Corrections" }

export default function CorrectionsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Corrections />
    </Suspense>
  )
}

async function Corrections() {
  await requirePagePermission("stock.manage")
  const corrections = await getCaveCorrections()
  return (
    <>
      <AdminHeading title="Corrections" lede="Chaque correction garde l’ancien chiffre, le nouveau, et le motif." />
      <CaveCorrections corrections={corrections} />
    </>
  )
}
