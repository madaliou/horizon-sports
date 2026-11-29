import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { formatXof } from "@/lib/money"
import { requirePagePermission } from "@/lib/auth/session"
import { clockLabel, dayName, getAdminFacility } from "@/modules/facilities/admin"
import { removePrice, removeSchedule } from "@/modules/facilities/actions"

import { FacilityForm, PriceForm, ScheduleForm } from "./forms"

export const metadata: Metadata = {
  title: "Installation",
}

type Params = Promise<{ slug: string }>

export default function AdminFacilityPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Editor params={params} />
    </Suspense>
  )
}

async function Editor({ params }: { params: Params }) {
  await requirePagePermission("settings.manage")
  const { slug } = await params
  const facility = await getAdminFacility(slug)
  if (!facility) notFound()

  return (
    <>
      <p className="mb-4 text-sm">
        <Link href="/admin/installations" className="underline decoration-line underline-offset-4">
          Installations
        </Link>
      </p>
      <AdminHeading title={facility.name} lede={facility.category.name} />
      <FacilityForm
        facility={{
          id: facility.id,
          slug: facility.slug,
          name: facility.name,
          nameEn: facility.nameEn ?? "",
          description: facility.description ?? "",
          descriptionEn: facility.descriptionEn ?? "",
          usageConditions: facility.usageConditions ?? "",
          usageConditionsEn: facility.usageConditionsEn ?? "",
          capacity: facility.capacity === null ? "" : String(facility.capacity),
          status: facility.status,
          isPublic: facility.isPublic,
        }}
      />

      <section className="mt-12 max-w-3xl border-t border-line pt-8">
        <h2 className="font-display text-2xl">Horaires</h2>
        {facility.schedules.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Aucun horaire. La vitrine le dit explicitement.</p>
        ) : (
          <ul className="mt-4 flex flex-col">
            {facility.schedules.map((slot) => (
              <li key={slot.id} className="flex items-center justify-between gap-4 border-b border-line py-2 text-sm">
                <span>
                  {dayName(slot.dayOfWeek)} · {clockLabel(slot.opensAt)} – {clockLabel(slot.closesAt)}
                </span>
                <form action={removeSchedule}>
                  <input type="hidden" name="facilityId" value={facility.id} />
                  <input type="hidden" name="slug" value={facility.slug} />
                  <input type="hidden" name="id" value={slot.id} />
                  <button type="submit" className="text-muted underline decoration-line underline-offset-4">
                    Retirer
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <ScheduleForm facilityId={facility.id} slug={facility.slug} />
      </section>

      <section className="mt-12 max-w-3xl border-t border-line pt-8">
        <h2 className="font-display text-2xl">Tarifs</h2>
        <p className="mt-2 text-sm text-muted">Montants entiers, en francs CFA. Un tarif actif apparaît sur la vitrine.</p>
        {facility.priceRules.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Aucun tarif publié.</p>
        ) : (
          <ul className="mt-4 flex flex-col">
            {facility.priceRules.map((price) => (
              <li key={price.id} className="flex items-center justify-between gap-4 border-b border-line py-2 text-sm">
                <span>
                  {price.label}
                  {price.labelEn ? <span className="text-muted" lang="en"> / {price.labelEn}</span> : null}
                  <span className="text-muted"> · {formatXof(price.amount)} F CFA</span>
                  {price.active ? "" : " · inactif"}
                </span>
                <form action={removePrice}>
                  <input type="hidden" name="facilityId" value={facility.id} />
                  <input type="hidden" name="slug" value={facility.slug} />
                  <input type="hidden" name="id" value={price.id} />
                  <button type="submit" className="text-muted underline decoration-line underline-offset-4">
                    Retirer
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <PriceForm facilityId={facility.id} slug={facility.slug} />
      </section>
    </>
  )
}
