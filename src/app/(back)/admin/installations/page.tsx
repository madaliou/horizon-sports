import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { listAdminFacilities } from "@/modules/facilities/admin"

export const metadata: Metadata = {
  title: "Installations",
}

const STATUS: Record<string, string> = {
  ACTIVE: "Ouverte",
  MAINTENANCE: "Maintenance",
  CLOSED: "Fermée",
}

export default function AdminFacilitiesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <FacilityIndex />
    </Suspense>
  )
}

async function FacilityIndex() {
  await requirePagePermission("settings.manage")
  const facilities = await listAdminFacilities()
  return (
    <>
      <AdminHeading
        title="Installations"
        lede="Description, dimensions, horaires, tarifs et activités publiés sur la vitrine. Le mode de réservation reste celui du lieu : la piscine ne devient pas un terrain."
      />
      <ul className="flex flex-col gap-3">
        {facilities.map((facility) => (
          <li key={facility.id}>
            <Link
              href={`/admin/installations/${facility.slug}`}
              className="grid gap-2 rounded-2xl border-l-4 border-[#c9a44a] bg-[#fffdf8] px-5 py-4 ring-1 ring-[#1e2a4a]/10 transition hover:ring-[#c9a44a] sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <span>
                <span className="block text-sm tracking-[0.16em] text-[#1e2a4a] uppercase">{facility.category.name}</span>
                <span className="font-display text-2xl text-[#1e2a4a]">{facility.name}</span>
              </span>
              <span className="text-base text-[#1e2a4a]">
                {STATUS[facility.status] ?? facility.status}
                {facility.isPublic ? "" : " · hors vitrine"}
                {` · ${facility._count.schedules} horaire${facility._count.schedules > 1 ? "s" : ""}`}
                {` · ${facility._count.priceRules} tarif${facility._count.priceRules > 1 ? "s" : ""}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
