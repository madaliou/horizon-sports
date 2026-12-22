import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { ConfirmAction } from "@/components/site-dialog"
import { formatXof } from "@/lib/money"
import { requirePagePermission } from "@/lib/auth/session"
import { clockLabel, getAdminFacility } from "@/modules/facilities/admin"
import { removeActivity, removePrice, removeSchedule } from "@/modules/facilities/actions"

import { ActivityForm, ActivityRow, FacilityForm, PriceForm, PriceRow, ScheduleForm, ScheduleRow } from "./forms"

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
          lengthMeters: facility.lengthMeters,
          widthMeters: facility.widthMeters,
          surface: facility.surface ?? "",
          surfaceEn: facility.surfaceEn ?? "",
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
              <li key={slot.id}>
                <ScheduleRow
                  facilityId={facility.id}
                  slug={facility.slug}
                  id={slot.id}
                  dayOfWeek={slot.dayOfWeek}
                  opensAt={clockLabel(slot.opensAt)}
                  closesAt={clockLabel(slot.closesAt)}
                />
                <div className="-mt-1 mb-2 flex justify-end">
                  <ConfirmAction
                    action={removeSchedule}
                    fields={{ facilityId: facility.id, slug: facility.slug, id: slot.id }}
                    trigger="Retirer"
                    title="Retirer l’horaire"
                    text={`Retirer ${clockLabel(slot.opensAt)} – ${clockLabel(slot.closesAt)} ?`}
                  />
                </div>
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
              <li key={price.id}>
                <PriceRow
                  facilityId={facility.id}
                  slug={facility.slug}
                  id={price.id}
                  labelFr={price.label}
                  labelEn={price.labelEn ?? ""}
                  amount={price.amount}
                  durationMinutes={price.durationMinutes === null ? "" : String(price.durationMinutes)}
                  active={price.active}
                />
                <div className="-mt-1 mb-2 flex justify-end">
                  <ConfirmAction
                    action={removePrice}
                    fields={{ facilityId: facility.id, slug: facility.slug, id: price.id }}
                    trigger="Retirer"
                    title="Retirer le tarif"
                    text={`Retirer « ${price.label} » (${formatXof(price.amount)} F CFA) ?`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <PriceForm facilityId={facility.id} slug={facility.slug} />
      </section>

      <section className="mt-12 max-w-3xl border-t border-line pt-8">
        <h2 className="font-display text-2xl">Activités</h2>
        <p className="mt-2 text-sm text-muted">
          Match, entraînement ou autre usage du lieu. Un montant vide reprend le tarif publié du créneau.
        </p>
        {facility.activities.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Aucune activité publiée.</p>
        ) : (
          <ul className="mt-4 flex flex-col">
            {facility.activities.map((activity) => (
              <li key={activity.id}>
                <ActivityRow
                  facilityId={facility.id}
                  slug={facility.slug}
                  id={activity.id}
                  name={activity.name}
                  nameEn={activity.nameEn ?? ""}
                  description={activity.description ?? ""}
                  descriptionEn={activity.descriptionEn ?? ""}
                  durationMinutes={activity.durationMinutes === null ? "" : String(activity.durationMinutes)}
                  price={activity.price === null ? "" : String(activity.price)}
                  active={activity.active}
                />
                <div className="-mt-1 mb-2 flex justify-end">
                  <ConfirmAction
                    action={removeActivity}
                    fields={{ facilityId: facility.id, slug: facility.slug, id: activity.id }}
                    trigger="Retirer"
                    title="Retirer l’activité"
                    text={`Retirer « ${activity.name} » ?`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <ActivityForm facilityId={facility.id} slug={facility.slug} />
      </section>
    </>
  )
}
