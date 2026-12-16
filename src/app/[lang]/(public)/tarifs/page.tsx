import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { pitchOrder } from "@/components/public/facility-icons"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { formatXof } from "@/lib/money"
import { listPublicFacilities } from "@/modules/facilities/public"
import { getOfferPricing } from "@/modules/offers/vitrine"

const CARD = "border border-[#c9a44a]/35 bg-[#fffdf8]"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/tarifs", (t) => ({ title: t.prices.title, description: t.prices.metaDescription }))
}

export default async function PricesPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<p className="px-5 py-16 text-sm text-muted">{t.common.loading}</p>}>
      <PricesBody />
    </Suspense>
  )
}

async function PricesBody() {
  const { lang, t, href } = await getDictionary()
  const [facilities, pricing] = await Promise.all([listPublicFacilities(lang), getOfferPricing(lang)])
  const pitches = facilities
    .filter((facility) => facility.bookingMode === "EXCLUSIVE" && facility.status !== "MAINTENANCE")
    .map((facility) => ({
      name: facility.name,
      slug: facility.slug,
      path: `/installations/${facility.slug}`,
      lines: facility.prices.map((price) => ({ label: price.label, amount: price.value })),
    }))
    .sort((a, b) => pitchOrder(a.path) - pitchOrder(b.path))
  const terrain = t.prices.modes[0]
  const pitchCards =
    pitches.length > 0 ? pitches : [{ name: terrain.title, slug: "", path: terrain.path, lines: [] as { label: string; amount: number }[] }]
  return (
    <section className="mx-auto flex w-full max-w-[90rem] flex-col gap-10 px-5 py-16 md:px-8 md:py-24">
      <header className="max-w-2xl">
        <span className="block h-1 w-14 bg-[#c9a44a]" />
        <h1 className="mt-4 font-display text-5xl leading-none text-[#1e2a4a] md:text-6xl">{t.prices.title}</h1>
        <p className="mt-4 text-lg text-[#1e2a4a]">{t.prices.lede}</p>
      </header>
      <div>
        <p className="text-[11px] tracking-[0.22em] text-[#1e2a4a] uppercase">{t.prices.modelsEyebrow}</p>
        <h2 className="mt-3 font-display text-4xl tracking-tight text-[#1e2a4a]">{t.prices.modelsTitle}</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pitchCards.map((pitch) => (
            <li key={pitch.path} className={`flex flex-col rounded-3xl px-6 py-7 ${CARD}`}>
              <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{pitch.name}</h3>
              <p className="mt-3 text-base leading-6 text-[#1e2a4a]">{t.prices.slot}</p>
              <ul className="mt-6 flex flex-col">
                {pitch.lines.length === 0 ? (
                  <li className="border-t border-[#1e2a4a]/10 py-3 text-base text-[#1e2a4a]">{t.prices.missing}</li>
                ) : (
                  pitch.lines.map((line) => (
                    <li key={line.label} className="flex items-baseline justify-between gap-4 border-t border-[#1e2a4a]/10 py-3 text-base text-[#1e2a4a]">
                      <span>{line.label}</span>
                      <span className="font-medium tabular-nums">
                        {formatXof(line.amount)} <span className="font-normal">{t.common.currency}</span>
                      </span>
                    </li>
                  ))
                )}
              </ul>
              <Link href={pitch.slug ? `${href("/")}?terrain=${pitch.slug}#reserver` : `${href("/")}#reserver`} className="mt-6 text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
                {t.home.reserve} →
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-5 grid gap-5 lg:grid-cols-2">
          {t.prices.modes.slice(1).map((mode) => (
            <li key={mode.path} className={`flex flex-col rounded-3xl px-6 py-7 ${CARD}`}>
              <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{mode.title}</h3>
              <p className="mt-3 text-base leading-6 text-[#1e2a4a]">{mode.text}</p>
              <ul className="mt-6 flex flex-col">
                {(mode.path.includes("piscine") ? pricing.pool : pricing.gymSessions).length === 0 ? (
                  <li className="border-t border-[#1e2a4a]/10 py-3 text-base text-[#1e2a4a]">{t.prices.missing}</li>
                ) : (
                  (mode.path.includes("piscine") ? pricing.pool : pricing.gymSessions).map((line) => (
                    <li key={line.label} className="flex items-baseline justify-between gap-4 border-t border-[#1e2a4a]/10 py-3 text-base text-[#1e2a4a]">
                      <span>{line.label}</span>
                      <span className="font-medium tabular-nums">
                        {formatXof(line.amount)} <span className="font-normal">{t.common.currency}</span>
                      </span>
                    </li>
                  ))
                )}
              </ul>
              <Link href={mode.path.includes("piscine") ? `${href("/")}?parcours=piscine#reserver` : `${href("/")}?parcours=salle#reserver`} className="mt-6 cursor-pointer text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
                {t.home.subscribe} →
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-[11px] tracking-[0.22em] text-[#1e2a4a] uppercase">{t.prices.membership.eyebrow}</p>
        <h2 className="mt-3 font-display text-4xl tracking-tight text-[#1e2a4a]">{t.prices.membership.title}</h2>
        <p className="mt-3 max-w-xl text-base leading-6 text-[#1e2a4a]">{t.prices.membership.text}</p>
        <Link href={`${href("/")}?parcours=salle#reserver`} className="mt-5 inline-flex h-9 cursor-pointer items-center rounded-full bg-[#1e2a4a] px-5 text-sm text-[#f6edd0] transition hover:bg-[#c9a44a] hover:text-[#1e2a4a]">
          {t.home.subscribe}
        </Link>
        {pricing.memberships.length === 0 ? (
          <p className="mt-8 text-base text-[#1e2a4a]">{t.prices.membership.note}</p>
        ) : (
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {pricing.memberships.map((plan) => (
              <li key={plan.code} className={`flex flex-col rounded-3xl px-6 py-7 ${CARD}`}>
                <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{plan.name}</h3>
                <p className="mt-4 font-display text-4xl tracking-tight text-[#1e2a4a]">
                  {formatXof(plan.price)}
                  <span className="ml-2 font-sans text-base font-normal text-[#1e2a4a]">{t.common.currency}</span>
                </p>
                <p className="mt-2 text-base text-[#1e2a4a]">
                  {plan.durationDays} {t.prices.membership.days}
                </p>
                {plan.description ? <p className="mt-4 text-base leading-6 text-[#1e2a4a]">{plan.description}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
