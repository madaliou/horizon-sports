import type { Metadata } from "next"
import { Suspense } from "react"

import { SalesDesk } from "@/components/admin/sales-desk"
import { SettledFilter } from "@/components/admin/settled-filter"
import { getSalesStats } from "@/modules/admin/sales"
import type { SettledPeriod } from "@/modules/orders/service"

export const metadata: Metadata = {
  title: "Administration",
}

type Search = Promise<{ periode?: string; date?: string; mois?: string; annee?: string }>

export default function AdminHomePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="text-base text-[#1e2a4a]">Chargement…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

async function Dashboard({ searchParams }: { searchParams: Search }) {
  const query = await searchParams
  const period: SettledPeriod = query.periode === "mois" || query.periode === "annee" ? query.periode : "jour"
  const raw = period === "mois" ? query.mois || "" : period === "annee" ? query.annee || "" : query.date || ""
  const sales = await getSalesStats(period, raw)
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <header>
          <h1 className="font-display text-3xl text-[#1e2a4a]">Tableau de bord</h1>
          <p className="mt-1 text-base text-[#1e2a4a]">Ventes de {sales.label}.</p>
        </header>
        <SettledFilter period={period} value={sales.value} path="/admin" className="flex flex-wrap items-center gap-2" />
      </div>
      <SalesDesk total={sales.total} lines={sales.lines} entries={sales.entries} />
    </>
  )
}
