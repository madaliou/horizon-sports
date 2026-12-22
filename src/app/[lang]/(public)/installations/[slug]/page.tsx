import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PlaceFrame } from "@/components/public/place-card"
import { PoolLife } from "@/components/public/pool-life"
import type { Locale } from "@/i18n/config"
import { alternates, getDictionary } from "@/i18n/server"
import { formatXof } from "@/lib/money"
import { isSlotStart } from "@/modules/bookings/slots"
import { facilityAction, getPublicFacility } from "@/modules/facilities/public"
import { listPoolOffers } from "@/modules/offers/pool"
import { listGymPlans } from "@/modules/subscriptions/plans"

type Params = Promise<{ slug: string }>
type Search = Promise<{ date?: string; time?: string }>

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

export default async function FacilityPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<p className="px-5 py-16 text-sm text-muted">{t.common.loading}</p>}>
      <FacilityArticle params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function FacilityArticle({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { slug } = await params
  const query = await searchParams
  const { lang, t, href } = await getDictionary()
  const facility = await getPublicFacility(slug, lang)
  if (!facility) notFound()
  const action = facilityAction(facility, lang)
  const f = t.facilities
  const gymPlans = facility.code === "GYM" ? await listGymPlans(lang) : []
  const poolOffers = facility.code === "POOL" ? await listPoolOffers(lang) : []
  const requested = facility.bookingMode === "EXCLUSIVE" ? slotRange(query.date, query.time, lang) : null
  const exclusiveHref = `${href("/")}#reserver`
  const journeyHref =
    facility.code === "GYM" ? `${href("/")}?parcours=salle#reserver` : facility.code === "POOL" ? `${href("/")}?parcours=piscine#reserver` : null

  const poolPage = facility.code === "POOL"
  return (
    <article className={`mx-auto flex w-full flex-col gap-14 px-5 py-16 md:py-24 ${poolPage ? "max-w-[90rem] text-[#1e2a4a] md:px-8" : "max-w-6xl"}`}>
      <header className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-end">
        <div className="flex flex-col gap-4">
          {poolPage ? <span className="block h-1 w-14 bg-[#c9a44a]" /> : null}
          <p className={`text-sm tracking-[0.16em] uppercase ${poolPage ? "text-[#1e2a4a]" : "text-muted"}`}>{facility.categoryName}</p>
          <h1 className="font-display text-5xl leading-none md:text-7xl">{facility.name}</h1>
          <p className={`max-w-xl text-lg leading-8 ${poolPage ? "text-[#1e2a4a]" : "text-muted"}`}>{facility.description}</p>
        </div>
        <div className="flex flex-col items-start gap-3">
          {facility.status === "MAINTENANCE" ? <p className="text-sm">{f.maintenance}</p> : null}
          {facility.bookingMode === "EXCLUSIVE" && requested ? null : (
            <Link
              href={poolPage ? "#acces" : (journeyHref ?? (facility.bookingMode === "EXCLUSIVE" ? exclusiveHref : action.href))}
              className={
                poolPage
                  ? "rounded-full bg-[#3b6ba8] px-5 py-3 text-sm text-[#fffdf8] transition hover:bg-[#c9a44a] hover:text-[#1e2a4a]"
                  : journeyHref || facility.bookingMode === "EXCLUSIVE"
                    ? "rounded-full bg-[#3b6ba8] px-5 py-3 text-sm text-[#fffdf8]"
                    : "rounded-full bg-accent px-5 py-3 text-sm text-accent-foreground"
              }
            >
              {poolPage ? f.actions.access : journeyHref ? t.home.reserve : action.label}
            </Link>
          )}
          {requested ? (
            <div className="w-full max-w-sm rounded-2xl border border-[#1e2a4a]/10 bg-[#f6f1e7] px-5 py-4 text-[#1e2a4a]">
              <span className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase">{f.requested}</span>
              <p className="mt-2 font-display text-3xl leading-none">{facility.name}</p>
              <p className="mt-3 text-sm">{requested.when}</p>
              <p className="mt-1 font-display text-2xl">{requested.start} – {requested.end}</p>
              <p className="mt-3 text-sm text-[#1e2a4a]/60">{t.home.note}</p>
              <p className="text-sm text-[#1e2a4a]/60">{t.home.locksAfterPay}</p>
            </div>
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

      {poolPage ? (
        <PoolLife
          offers={poolOffers}
          copy={f.poolLife}
          currency={t.common.currency}
          journeyHref={(code) => `${href("/")}?parcours=piscine&formule=${code}#reserver`}
        />
      ) : null}

      {facility.bookingMode === "EXCLUSIVE" || facility.size || facility.surface || facility.capacity ? (
        <section className="grid gap-6 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-3" aria-labelledby="fiche">
          <h2 id="fiche" className="sr-only">
            {f.dimensions}
          </h2>
          <Fact label={f.dimensions} missing={f.dimensionsMissing}>
            {facility.size}
          </Fact>
          <Fact label={f.surface} missing={null}>
            {facility.surface}
          </Fact>
          {facility.capacity ? (
            <p>
              <span className="block text-sm text-muted">{f.capacity}</span>
              <span className="font-display text-3xl">{facility.capacity}</span>
            </p>
          ) : null}
        </section>
      ) : null}

      <section className={`grid gap-10 border-t border-line pt-10 ${poolPage ? "" : "md:grid-cols-2"}`} aria-labelledby="infos">
        <div className="flex flex-col gap-3">
          <h2 id="infos" className="font-display text-3xl">
            {f.hours}
          </h2>
          {facility.schedules.length === 0 ? (
            <p className={poolPage ? "text-base text-[#1e2a4a]" : "text-muted"}>{f.hoursMissing}</p>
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
        {poolPage ? null : (
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-3xl">{f.prices}</h2>
          {facility.prices.length === 0 ? (
            <p className="text-muted">{f.pricesMissing}</p>
          ) : (
            <ul>
              {facility.prices.map((price) => (
                <li key={price.id} className="flex justify-between gap-4 border-b border-line py-2 text-sm">
                  <span>
                    {price.label}
                    {price.duration ? <span className="mt-0.5 block text-xs tracking-[0.12em] text-muted uppercase">{price.duration}</span> : null}
                  </span>
                  <span>
                    {price.amount} <span className="text-muted">{t.common.currency}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        )}
      </section>

      {facility.bookingMode === "EXCLUSIVE" || facility.activities.length > 0 ? (
        <section className="border-t border-line pt-10" aria-labelledby="activites">
          <h2 id="activites" className="font-display text-3xl">
            {f.activitiesTitle}
          </h2>
          {facility.activities.length === 0 ? (
            <p className="mt-4 text-muted">{f.activitiesMissing}</p>
          ) : (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {facility.activities.map((activity) => (
                <li key={activity.id} className="flex h-full flex-col rounded-2xl border border-[#1e2a4a]/10 bg-[#fffdf8] px-5 py-5 text-[#1e2a4a]">
                  <span className="font-display text-2xl tracking-tight">{activity.name}</span>
                  {activity.description ? <p className="mt-2 text-sm leading-6 text-[#5c6478]">{activity.description}</p> : null}
                  <p className="mt-4 font-display text-3xl leading-none tabular-nums">
                    {activity.price ? (
                      <>
                        {activity.price} <span className="font-sans text-sm">{t.common.currency}</span>
                      </>
                    ) : (
                      <span className="font-sans text-sm leading-6">{f.followsSlot}</span>
                    )}
                  </p>
                  {activity.duration ? (
                    <span className="mt-2 text-xs tracking-[0.14em] text-[#1e2a4a] uppercase">
                      {f.duration} · {activity.duration}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {facility.equipment.length > 0 || facility.usageConditions ? (
        <section className="grid gap-8 border-t border-line pt-10 md:grid-cols-2">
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
          {gymPlans.length === 0 && facility.plans.length === 0 ? (
            <p className="mt-4 text-muted">{f.plansMissing}</p>
          ) : gymPlans.length > 0 ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {gymPlans.map((plan) => (
                <li key={plan.code}>
                  <Link
                    href={`${href("/")}?parcours=salle&formule=${plan.code}#reserver`}
                    className="flex h-full flex-col rounded-2xl border border-[#1e2a4a]/10 bg-[#f6f1e7] px-4 py-4 text-[#1e2a4a]"
                  >
                    <span className="text-sm">{plan.name}</span>
                    <span className="mt-3 font-display text-3xl leading-none tabular-nums">
                      {formatXof(plan.price)} <span className="font-sans text-sm">{t.common.currency}</span>
                    </span>
                    <span className="mt-2 text-sm text-[#1e2a4a]/60">
                      {plan.sessionCount === 1 ? t.receipt.oneSession : `${plan.durationDays} ${f.days}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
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

      {facility.code === "RESTAURANT" ? (
        <section className="border-t border-line pt-10">
          <h2 className="font-display text-3xl">{f.onSite}</h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted">{f.onSiteText}</p>
          <Link href={href("/menu")} className="mt-6 inline-flex h-9 items-center rounded-lg bg-[#3b6ba8] px-4 text-sm text-[#fffdf8]">
            {t.menu.see}
          </Link>
        </section>
      ) : null}
    </article>
  )
}

function Fact({ label, missing, children }: { label: string; missing: string | null; children: string | null }) {
  if (!children && !missing) return null
  return (
    <p>
      <span className="block text-sm text-muted">{label}</span>
      {children ? (
        <span className="mt-1 block font-display text-3xl leading-tight">{children}</span>
      ) : (
        <span className="mt-1 block text-muted">{missing}</span>
      )}
    </p>
  )
}

function slotRange(date: string | undefined, time: string | undefined, lang: Locale) {
  if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  if (!isSlotStart(hour, minute)) return null
  const value = new Date(Date.UTC(year, month - 1, day, hour, minute))
  if (Number.isNaN(value.getTime())) return null
  const end = new Date(value.getTime() + 90 * 60 * 1000)
  const locale = lang === "en" ? "en-GB" : "fr-FR"
  const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })
  return {
    when: new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(value),
    start: clock.format(value),
    end: clock.format(end),
  }
}
