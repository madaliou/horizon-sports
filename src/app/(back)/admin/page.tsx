import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { getAdminOverview } from "@/modules/admin/overview"

export const metadata: Metadata = {
  title: "Administration",
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Dashboard />
    </Suspense>
  )
}

async function Dashboard() {
  const overview = await getAdminOverview()
  const figures = [
    { label: "Installations", value: overview.facilities },
    { label: "Clients", value: overview.customers },
    { label: "Comptes", value: overview.users },
  ]
  return (
    <>
      <AdminHeading
        title="Tableau de bord"
        lede="Ce qui est en base aujourd’hui. Les modules de réservation, de caisse et de stock s’ajouteront ici."
      />
      <ul className="grid gap-4 sm:grid-cols-3">
        {figures.map((figure) => (
          <li key={figure.label} className="rounded-2xl bg-surface px-5 py-4 ring-1 ring-ink/10">
            <p className="text-sm text-muted">{figure.label}</p>
            <p className="mt-2 font-display text-4xl">{figure.value}</p>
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
