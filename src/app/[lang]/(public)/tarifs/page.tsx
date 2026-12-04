import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { pitchOrder } from "@/components/public/facility-icons"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { formatXof } from "@/lib/money"
import { listPublicFacilities } from "@/modules/facilities/public"

const TONES = [
  "border-[#eadfb4] bg-[#fbf6e4]",
  "border-[#d7deee] bg-[#eef1f8]",
  "border-[#eadfb4] bg-[#fbf6e4]",
  "border-[#d5dced] bg-[#e7edf7]",
]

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
  const facilities = await listPublicFacilities(lang)
  const pitches = facilities
    .filter((facility) => facility.bookingMode === "EXCLUSIVE" && facility.status !== "MAINTENANCE")
    .map((facility) => ({ name: facility.name, slug: facility.slug, path: `/installations/${facility.slug}` }))
    .sort((a, b) => pitchOrder(a.path) - pitchOrder(b.path))
  const terrain = t.prices.modes[0]
  const pitchCards = pitches.length > 0 ? pitches : [{ name: terrain.title, slug: "", path: terrain.path }]
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-16 md:py-24">
      <header className="max-w-2xl">
        <h1 className="font-display text-5xl leading-none md:text-6xl">{t.prices.title}</h1>
        <p className="mt-4 text-lg text-muted">{t.prices.lede}</p>
      </header>
      <div>
        <p className="text-[11px] tracking-[0.22em] text-[#1e2a4a] uppercase">{t.prices.modelsEyebrow}</p>
        <h2 className="mt-3 font-display text-4xl tracking-tight text-[#1e2a4a]">{t.prices.modelsTitle}</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pitchCards.map((pitch, index) => (
            <li key={pitch.path} className={`flex flex-col rounded-3xl border px-6 py-7 ${TONES[index % TONES.length]}`}>
              <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{pitch.name}</h3>
              <p className="mt-3 text-sm leading-6 text-[#5c6478]">{t.prices.slot}</p>
              <ul className="mt-6 flex flex-col">
                {terrain.lines.map((line) => (
                  <li key={line.label} className="flex items-baseline justify-between gap-4 border-t border-[#1e2a4a]/10 py-3 text-sm">
                    <span>{line.label}</span>
                    <span className="font-medium text-[#1e2a4a] tabular-nums">
                      {formatXof(line.amount)} <span className="font-normal text-[#5c6478]">{t.common.currency}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href={pitch.slug ? `${href("/")}?terrain=${pitch.slug}#reserver` : `${href("/")}#reserver`} className="mt-6 text-sm text-[#1e2a4a]">
                {t.home.reserve} →
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-5 grid gap-5 lg:grid-cols-2">
          {t.prices.modes.slice(1).map((mode, index) => (
            <li key={mode.path} className={`flex flex-col rounded-3xl border px-6 py-7 ${TONES[index % 2]}`}>
              <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{mode.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#5c6478]">{mode.text}</p>
              <ul className="mt-6 flex flex-col">
                {mode.lines.map((line) => (
                  <li key={line.label} className="flex items-baseline justify-between gap-4 border-t border-[#1e2a4a]/10 py-3 text-sm">
                    <span>{line.label}</span>
                    <span className="font-medium text-[#1e2a4a] tabular-nums">
                      {formatXof(line.amount)} <span className="font-normal text-[#5c6478]">{t.common.currency}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href={mode.path.includes("piscine") ? `${href("/")}?parcours=piscine#reserver` : `${href("/")}?parcours=salle#reserver`} className="mt-6 text-sm text-[#1e2a4a]">
                {t.home.subscribe} →
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-[11px] tracking-[0.22em] text-[#1e2a4a] uppercase">{t.prices.membership.eyebrow}</p>
        <h2 className="mt-3 font-display text-4xl tracking-tight text-[#1e2a4a]">{t.prices.membership.title}</h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[#5c6478]">{t.prices.membership.text}</p>
        <Link href={`${href("/")}?parcours=salle#reserver`} className="mt-5 inline-flex h-9 items-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]">
          {t.home.subscribe}
        </Link>
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {t.prices.membership.plans.map((plan, index) => (
            <li key={plan.name} className={`flex flex-col rounded-3xl border px-6 py-7 ${TONES[index]}`}>
              <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{plan.name}</h3>
              <p className="mt-4 font-display text-4xl tracking-tight text-[#1e2a4a]">
                {formatXof(plan.amount)}
                <span className="ml-2 font-sans text-sm font-normal text-[#5c6478]">{t.common.currency}</span>
              </p>
              <p className="mt-2 text-sm text-[#5c6478]">
                {plan.days} {t.prices.membership.days}
              </p>
              <p className="mt-4 text-sm leading-6 text-[#5c6478]">{plan.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
