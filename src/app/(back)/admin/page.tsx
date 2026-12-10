import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { SalesDesk } from "@/components/admin/sales-desk"
import { SettledFilter } from "@/components/admin/settled-filter"
import { getAdminOverview } from "@/modules/admin/overview"
import { getSalesStats } from "@/modules/admin/sales"
import type { SettledPeriod } from "@/modules/orders/service"

export const metadata: Metadata = {
  title: "Administration",
}

type Search = Promise<{ periode?: string; date?: string; mois?: string; annee?: string }>

export default function AdminHomePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

async function Dashboard({ searchParams }: { searchParams: Search }) {
  const query = await searchParams
  const period: SettledPeriod = query.periode === "mois" || query.periode === "annee" ? query.periode : "jour"
  const raw = period === "mois" ? query.mois || "" : period === "annee" ? query.annee || "" : query.date || ""
  const [overview, sales] = await Promise.all([getAdminOverview(), getSalesStats(period, raw)])
  const figures = [
    { label: "Installations", value: overview.facilities },
    { label: "Clients", value: overview.customers },
    { label: "Comptes", value: overview.users },
  ]
  return (
    <>
      <AdminHeading
        title="Tableau de bord"
        lede={`Ventes de ${sales.label} : salle, terrains, piscine, restaurant et bar.`}
      />
      <section>
        <SettledFilter period={period} value={sales.value} path="/admin" />
        <SalesDesk total={sales.total} lines={sales.lines} entries={sales.entries} />
      </section>
      <ul className="mt-10 grid gap-4 sm:grid-cols-3">
        {figures.map((figure) => (
          <li key={figure.label} className="overflow-hidden rounded-2xl bg-[#fffdf8] ring-1 ring-[#1e2a4a]/10">
            <span className="block h-1 bg-[#c9a44a]" />
            <div className="px-5 py-4">
              <p className="text-sm text-[#6b645c]">{figure.label}</p>
              <p className="mt-2 font-display text-4xl text-[#1e2a4a]">{figure.value}</p>
            </div>
          </li>
        ))}
      </ul>
      <section className="mt-10 max-w-2xl">
        <h2 className="font-display text-2xl">À publier</h2>
        {overview.gaps.length === 0 ? (
          <p className="mt-3 text-muted">L’adresse, les horaires et les tarifs sont renseignés.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {overview.gaps.map((gap) => (
              <li key={gap.label}>
                <Link href={gap.href} className="text-sm underline decoration-line underline-offset-4">
                  {gap.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-10 max-w-2xl">
        <h2 className="font-display text-2xl">À traduire</h2>
        {overview.english.length === 0 ? (
          <p className="mt-3 text-muted">Chaque texte publié a sa version anglaise.</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Sur /en, un texte sans traduction s’affiche en français.</p>
            <ul className="mt-4 flex flex-col gap-3">
              {overview.english.map((gap) => (
                <li key={gap.label}>
                  <Link href={gap.href} className="text-sm underline decoration-line underline-offset-4">
                    {gap.label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}
