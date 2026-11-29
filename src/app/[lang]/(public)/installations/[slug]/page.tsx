import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PlaceFrame } from "@/components/public/place-card"
import { alternates, getDictionary } from "@/i18n/server"
import { facilityAction, getPublicFacility } from "@/modules/facilities/public"

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const { lang, t } = await getDictionary()
  const facility = await getPublicFacility(slug, lang)
  if (!facility) return { title: t.facilities.fallbackTitle }
  return {
    title: facility.name,
    description: facility.description ?? undefined,
    alternates: alternates(lang, `/installations/${slug}`),
  }
}

export default async function FacilityPage({ params }: { params: Params }) {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<p className="px-5 py-16 text-sm text-muted">{t.common.loading}</p>}>
      <FacilityArticle params={params} />
    </Suspense>
  )
}

async function FacilityArticle({ params }: { params: Params }) {
  const { slug } = await params
  const { lang, t } = await getDictionary()
  const facility = await getPublicFacility(slug, lang)
  if (!facility) notFound()
  const action = facilityAction(facility, lang)
  const f = t.facilities

  return (
    <article className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-5 py-16 md:py-24">
      <header className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-end">
        <div className="flex flex-col gap-4">
          <p className="text-sm tracking-[0.16em] text-muted uppercase">{facility.categoryName}</p>
          <h1 className="font-display text-5xl leading-none md:text-7xl">{facility.name}</h1>
          <p className="max-w-xl text-lg leading-8 text-muted">{facility.description}</p>
        </div>
        <div className="flex flex-col items-start gap-3">
          {facility.status === "MAINTENANCE" ? <p className="text-sm">{f.maintenance}</p> : null}
          <Link href={action.href} className="rounded-full bg-accent px-5 py-3 text-sm text-accent-foreground">
            {action.label}
          </Link>
          {facility.bookingMode === "EXCLUSIVE" ? (
            <p className="max-w-xs text-sm text-muted">{f.bookingNote}</p>
          ) : null}
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl ring-1 ring-ink/10">
        <PlaceFrame
          name={facility.name}
          code={facility.code}
          image={facility.images[0]}
          className="aspect-[16/9] md:aspect-[2/1]"
        />
      </div>
      {facility.images.length > 1 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {facility.images.slice(1).map((image) => (
            <li key={image.src} className="overflow-hidden rounded-2xl ring-1 ring-ink/10">
              <PlaceFrame name={facility.name} code={facility.code} image={image} />
            </li>
          ))}
        </ul>
      ) : null}

      <section className="grid gap-10 border-t border-line pt-10 md:grid-cols-2" aria-labelledby="infos">
        <div className="flex flex-col gap-3">
          <h2 id="infos" className="font-display text-3xl">
            {f.hours}
          </h2>
          {facility.schedules.length === 0 ? (
            <p className="text-muted">{f.hoursMissing}</p>
          ) : (
            <ul>
              {facility.schedules.map((slot) => (
                <li key={`${slot.day}-${slot.hours}`} className="flex justify-between gap-4 border-b border-line py-2 text-sm">
                  <span>{slot.day}</span>
                  <span>{slot.hours}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-3xl">{f.prices}</h2>
          {facility.prices.length === 0 ? (
            <p className="text-muted">{f.pricesMissing}</p>
          ) : (
            <ul>
              {facility.prices.map((price) => (
                <li key={price.id} className="flex justify-between gap-4 border-b border-line py-2 text-sm">
                  <span>{price.label}</span>
                  <span>
                    {price.amount} <span className="text-muted">{t.common.currency}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {facility.capacity || facility.equipment.length > 0 || facility.usageConditions ? (
        <section className="grid gap-8 border-t border-line pt-10 md:grid-cols-3">
          {facility.capacity ? (
            <p>
              <span className="block text-sm text-muted">{f.capacity}</span>
              <span className="font-display text-3xl">{facility.capacity}</span>
            </p>
          ) : null}
          {facility.equipment.length > 0 ? (
            <div>
              <h2 className="text-sm text-muted">{f.equipment}</h2>
              <ul className="mt-2">
                {facility.equipment.map((item) => (
                  <li key={item.name}>
                    {item.name}
                    {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {facility.usageConditions ? (
            <div>
              <h2 className="text-sm text-muted">{f.conditions}</h2>
              <p className="mt-2 whitespace-pre-line">{facility.usageConditions}</p>
            </div>
          ) : null}
        </section>
      ) : null}

      {facility.closures.length > 0 ? (
        <section>
          <h2 className="font-display text-3xl">{f.closures}</h2>
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {facility.closures.map((closure) => (
              <li key={closure.id}>
                {closure.reason} — {closure.when}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {facility.code === "GYM" ? (
        <section id="formules" className="border-t border-line pt-10">
          <h2 className="font-display text-3xl">{f.plans}</h2>
          {facility.plans.length === 0 ? (
            <p className="mt-4 text-muted">{f.plansMissing}</p>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {facility.plans.map((plan) => (
                <li key={plan.id} className="border border-line bg-surface p-5">
                  <h3 className="font-display text-2xl">{plan.name}</h3>
                  {plan.description ? <p className="mt-2 text-sm text-muted">{plan.description}</p> : null}
                  <p className="mt-4">
                    {plan.price} <span className="text-sm text-muted">{t.common.currency}</span>
                  </p>
                  <p className="text-sm text-muted">
                    {plan.durationDays} {f.days}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <h2 className="mt-10 font-display text-3xl">{f.classes}</h2>
          {facility.classes.length === 0 ? (
            <p className="mt-4 text-muted">{f.classesMissing}</p>
          ) : (
            <ul className="mt-4 flex flex-col">
              {facility.classes.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-2 border-b border-line py-3 text-sm">
                  <span>{item.title}</span>
                  <span className="text-muted">
                    {item.when}
                    {item.price ? ` · ${item.price} ${t.common.currency}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {facility.code === "POOL" ? (
        <section id="acces" className="border-t border-line pt-10">
          <h2 className="font-display text-3xl">{f.access}</h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted">{f.accessText}</p>
        </section>
      ) : null}

      {facility.code === "RESTAURANT" ? (
        <section className="border-t border-line pt-10">
          <h2 className="font-display text-3xl">{f.onSite}</h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted">{f.onSiteText}</p>
        </section>
      ) : null}
    </article>
  )
}
