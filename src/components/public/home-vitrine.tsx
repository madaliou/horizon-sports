import Link from "next/link"
import type { ReactNode } from "react"

import { brand } from "@/config/brand"
import { pick } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { getDictionary } from "@/i18n/server"
import { formatXof } from "@/lib/money"
import { listPitchHolds, listPublicFacilities } from "@/modules/facilities/public"
import { listPoolOffers } from "@/modules/offers/pool"
import { listGymPlans } from "@/modules/subscriptions/plans"

import { markFor, pitchOrder } from "./facility-icons"
import { HeroStage, type HeroSlide } from "./hero-stage"
import { LifeMarks } from "./life-marks"
import { PlaceGlobe } from "./place-globe"
import { QuickBook } from "./quick-book"

type Href = (path: string) => string
type Place = { href: string; title: string; text: string; icon: string; image: string }

function placePhoto(path: string) {
  if (path.includes("petit-terrain")) return "/images/slide/petit-terrain.jpg"
  if (path.includes("football")) return "/images/slide/football.jpg"
  if (path.includes("tennis")) return "/images/slide/tennis.jpg"
  if (path.includes("basket")) return "/images/slide/basket.jpg"
  if (path.includes("salle-de-gym")) return "/images/slide/gym.jpg"
  if (path.includes("piscine")) return "/images/slide/piscine.jpg"
  if (path.includes("bar") || path.endsWith("/menu")) return "/images/slide/bar-restaurant-5.jpg"
  return "/images/slide/football.jpg"
}

function journeyHref(href: Href, path: string) {
  const home = href("/")
  if (path === "/installations") return `${home}#reserver`
  if (path.includes("salle-de-gym")) return `${home}?parcours=salle#reserver`
  if (path.includes("piscine")) return `${home}?parcours=piscine#reserver`
  return href(path)
}

export function HomeFrame({
  t,
  href,
  book,
  slides,
  places,
  pitches,
  modes,
}: {
  t: Dictionary
  href: Href
  book: ReactNode
  slides: HeroSlide[]
  places: Place[]
  pitches: { name: string; path: string; slug: string; lines: { label: string; amount: number }[] }[]
  // Cartes salle et piscine avec leurs prix lus en base. Sans elles (écran de chargement), les cartes s'affichent sans prix.
  modes?: { path: string; lines: { label: string; amount: number }[] }[]
}) {
  return (
    <>
    <section className="relative">
      <div className="relative h-[32rem] md:h-[44rem] lg:h-[48rem]">
        <HeroStage
          slides={slides}
          fallback={brand.name}
          previous={t.home.previous}
          next={t.home.next}
          subtitle={t.home.subtitle}
        />
      </div>
      <div className="relative z-20 mx-auto w-full max-w-[90rem] px-5 pt-8 md:px-8 md:pt-12">{book}</div>
    </section>

    {places.length > 0 ? (
      <section className="pt-20 text-[#1e2a4a] md:pt-28" aria-labelledby="lieux">
        <div className="mx-auto w-full max-w-[90rem] px-5 md:px-8">
          <span className="block h-1 w-14 bg-[#c9a44a]" />
          <h2 id="lieux" className="mt-5 font-display text-4xl tracking-tight md:text-5xl">
            {t.facilities.title}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#1e2a4a]/70 md:text-lg">{t.home.lede}</p>
          <PlaceGlobe className="mt-10" see={t.home.sheet} grid="grid-cols-2 lg:grid-cols-4" cards={places} />
        </div>
      </section>
    ) : null}

    <section
      className={`mx-auto w-full max-w-[90rem] px-5 text-[#1e2a4a] md:px-8 ${places.length > 0 ? "pt-20 md:pt-28" : "pt-16 md:pt-20"} pb-8 md:pb-12`}
      aria-labelledby="tarifs-vitrine"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="block h-1 w-14 bg-[#c9a44a]" />
          <p className="mt-5 text-xs tracking-[0.22em] text-[#c9a44a] uppercase">{t.prices.modelsEyebrow}</p>
          <h2 id="tarifs-vitrine" className="mt-2 font-display text-4xl tracking-tight text-[#1e2a4a] md:text-5xl">
            {t.prices.modelsTitle}
          </h2>
        </div>
        <Link href={href("/tarifs")} className="text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4 hover:text-[#3b6ba8]">
          {t.nav.prices} →
        </Link>
      </div>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {(pitches.length > 0
          ? pitches
          : [{ name: t.prices.modes[0].title, path: t.prices.modes[0].path, slug: "", lines: [] }]
        ).map((pitch) => (
          <li key={pitch.path}>
            <ModelCard
              href={pitches.length > 0 ? `${href("/")}?terrain=${pitch.slug}#reserver` : journeyHref(href, pitch.path)}
              title={pitch.name}
              text={t.prices.slot}
              lines={pitch.lines}
              empty={pitches.length > 0 ? t.prices.missing : undefined}
              action={t.home.reserve}
              currency={t.common.currency}
            />
          </li>
        ))}
      </ul>
      <ul className="mt-5 grid gap-5 lg:grid-cols-2">
        {t.prices.modes.slice(1).map((mode) => (
          <li key={mode.path}>
            <ModelCard
              href={journeyHref(href, mode.path)}
              title={mode.title}
              text={mode.text}
              lines={modes?.find((item) => item.path === mode.path)?.lines ?? []}
              empty={modes ? t.prices.missing : undefined}
              action={t.home.subscribe}
              currency={t.common.currency}
            />
          </li>
        ))}
      </ul>
    </section>

    <LifeMarks />
    </>
  )
}

function cardTone() {
  return { fill: "bg-[#fffdf8]", bar: "bg-[#c9a44a]", border: "border-[#1e2a4a]/10", hover: "hover:bg-[#fffdf8]" }
}

function ModelCard({
  href,
  title,
  text,
  lines,
  empty,
  action,
  currency,
}: {
  href: string
  title: string
  text: string
  lines: { label: string; amount: number }[]
  empty?: string
  action: string
  currency: string
}) {
  const tone = cardTone()
  return (
    <Link
      href={href}
      className={`group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border ${tone.border} ${tone.fill} text-[#1e2a4a] transition duration-300 hover:-translate-y-1 hover:border-[#c9a44a] ${tone.hover} hover:shadow-[0_28px_56px_-32px_rgba(30,42,74,0.35)]`}
    >
      <span className={`block h-1 w-full ${tone.bar}`} />
      <span className="block px-6 pt-6 font-display text-2xl leading-tight tracking-tight text-[#1e2a4a] md:px-7 md:text-3xl">{title}</span>
      <span className="flex flex-1 flex-col px-6 pt-2 pb-7 md:px-7">
        <p className="pb-2 text-base leading-6 text-[#1e2a4a]">{text}</p>
        <ul>
          {lines.length === 0 && empty ? (
            <li className="border-t border-[#1e2a4a]/10 py-2.5 text-base text-[#1e2a4a]">{empty}</li>
          ) : null}
          {lines.map((line) => (
            <li key={line.label} className="flex items-baseline justify-between gap-4 border-t border-[#1e2a4a]/10 py-2.5 text-base">
              <span className="text-[#1e2a4a]">{line.label}</span>
              <span className="font-display text-xl tracking-tight text-[#1e2a4a]">
                {formatXof(line.amount)}
                <span className="ml-1.5 font-sans text-sm font-normal text-[#1e2a4a]">{currency}</span>
              </span>
            </li>
          ))}
        </ul>
        <span className="mt-auto inline-flex items-center gap-2 pt-4 text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
          {action}
          <span aria-hidden className="no-underline transition group-hover:translate-x-1">→</span>
        </span>
      </span>
    </Link>
  )
}

export async function HomeLive({
  t,
  href,
  searchParams,
}: {
  t: Dictionary
  href: Href
  searchParams: Promise<{ parcours?: string; formule?: string; terrain?: string }>
}) {
  const query = await searchParams
  const { lang } = await getDictionary()
  const facilities = await listPublicFacilities(lang)
  const bookable = facilities.filter((facility) => facility.bookingMode === "EXCLUSIVE" && facility.status !== "MAINTENANCE")
  const pitches = bookable
    .map((facility) => ({
      name: facility.name,
      slug: facility.slug,
      path: href(`/installations/${facility.slug}`),
      price: facility.pitchPrice,
      lines: facility.prices.map((price) => ({ label: price.label, amount: price.value })),
    }))
    .sort((a, b) => pitchOrder(a.path) - pitchOrder(b.path))
  const busy = await listPitchHolds(bookable.map((facility) => ({ id: facility.id, path: href(`/installations/${facility.slug}`) })))
  const plans = await listGymPlans(lang)
  const poolOffers = await listPoolOffers(lang)
  const offers = {
    gym: plans.map((plan) => ({
      code: plan.code,
      name: plan.name,
      price: plan.price,
      detail: plan.sessionCount === 1 ? t.receipt.oneSession : `${plan.durationDays} ${t.receipt.days}`,
      group: (plan.sessionCount === 1 ? "session" : "plan") as "session" | "plan",
    })),
    pool: poolOffers.map((offer) => ({
      code: offer.code,
      name: offer.name,
      price: offer.amount,
      detail: "",
    })),
  }
  const initialMode = query.parcours === "salle" ? "gym" : query.parcours === "piscine" ? "pool" : "pitch"
  const initialPitch = Math.max(0, pitches.findIndex((item) => item.slug === query.terrain))
  const slides = [
    {
      src: "/images/slide/football.jpg",
      name: pick(lang, "Grand terrain de football", "Large football pitch"),
      alt: pick(lang, "Grand terrain de football vu du grillage", "Large football pitch seen through the fence"),
    },
    {
      src: "/images/slide/basket.jpg",
      name: pick(lang, "Terrain de basket-ball", "Basketball court"),
      alt: pick(lang, "Terrain de basket-ball et son panier", "Basketball court and its hoop"),
    },
    {
      src: "/images/slide/piscine.jpg",
      name: pick(lang, "Piscine", "Swimming pool"),
      alt: pick(lang, "Piscine extérieure et sa fresque", "Outdoor pool and its mural"),
    },
    {
      src: "/images/slide/petit-terrain.jpg",
      name: pick(lang, "Terrain de foot moins grand", "Smaller football pitch"),
      alt: pick(lang, "Terrain de foot moins grand et son grillage", "Smaller football pitch and its fence"),
    },
    {
      src: "/images/slide/tennis.jpg",
      name: pick(lang, "Terrain de tennis", "Tennis court"),
      alt: pick(lang, "Terrain de tennis et son filet", "Tennis court and its net"),
    },
    {
      src: "/images/slide/gym.jpg",
      name: pick(lang, "Salle de gym", "Gym"),
      alt: pick(lang, "Salle de gym et ses haltères", "Gym and its dumbbells"),
    },
    {
      src: "/images/slide/bar-restaurant-5.jpg",
      name: pick(lang, "Bar-restaurant", "Bar-restaurant"),
      alt: pick(lang, "Salle du bar-restaurant", "Bar-restaurant dining room"),
    },
  ]

  return (
    <HomeFrame
      t={t}
      href={href}
      slides={slides}
      pitches={pitches}
      modes={[
        {
          path: "/installations/salle-de-gym",
          lines: plans.filter((plan) => plan.sessionCount === 1).map((plan) => ({ label: plan.name, amount: plan.price })),
        },
        { path: "/installations/piscine", lines: poolOffers.map((offer) => ({ label: offer.name, amount: offer.amount })) },
      ]}
      places={[
        ...t.home.cards
          .filter((card) => card.path === "/menu")
          .map((card) => ({
            href: href(card.path),
            title: card.title,
            text: card.text,
            icon: card.icon,
            image: placePhoto(card.path),
          })),
        ...pitches.map((pitch) => ({
          href: pitch.path,
          title: pitch.name,
          text: t.home.slotLength,
          icon: markFor(pitch.path),
          image: placePhoto(pitch.path),
        })),
        ...t.home.cards
          .filter((card) => card.path !== "/menu")
          .map((card) => ({
            href: href(card.path),
            title: card.title,
            text: card.text,
            icon: card.icon,
            image: placePhoto(card.path),
          })),
      ]}
      book={
        <QuickBook
          pitches={pitches}
          busy={busy}
          offers={offers}
          currency={t.common.currency}
          initialMode={initialMode}
          initialCode={query.formule ?? null}
          initialPitch={initialPitch}
          anchor={Boolean(query.parcours || query.terrain || query.formule)}
          locale={lang}
          labels={{
            quick: t.home.quick,
            section: t.home.section,
            pitches: t.home.pitches,
            pitch: t.home.pitch,
            date: t.home.date,
            time: t.home.time,
            today: t.home.today,
            tomorrow: t.home.tomorrow,
            slotLength: t.home.slotLength,
            reserve: t.home.reserve,
            priceFollows: t.home.priceFollows,
            locksAfterPay: t.home.locksAfterPay,
            payTitle: t.home.payTitle,
            payText: t.home.payText,
            guestPhone: t.home.guestPhone,
            guestCountry: t.home.guestCountry,
            payConfirm: t.home.payConfirm,
            close: t.home.close,
            taken: t.home.taken,
            closed: t.home.closed,
            badContact: t.home.badContact,
            confirmed: t.home.confirmed,
            reference: t.home.reference,
            downloadReceipt: t.home.downloadReceipt,
            referenceHint: t.home.referenceHint,
            findReceipt: t.home.findReceipt,
            free: t.home.free,
            reserved: t.home.reserved,
            pickDay: t.home.pickDay,
            noSlots: t.home.noSlots,
            previousMonth: t.home.previousMonth,
            nextMonth: t.home.nextMonth,
            oneFree: t.home.oneFree,
            manyFree: t.home.manyFree,
            oneReserved: t.home.oneReserved,
            manyReserved: t.home.manyReserved,
            book: t.home.book,
            note: t.home.note,
            past: t.home.past,
            empty: t.home.empty,
            journey: t.home.journey,
            journeyPitch: t.home.journeyPitch,
            journeyGym: t.home.journeyGym,
            journeyPool: t.home.journeyPool,
            gymShort: t.home.gymShort,
            subscribe: t.home.subscribe,
            poolShort: t.home.poolShort,
            bySession: t.home.bySession,
            byPlan: t.home.byPlan,
            payOfferTitle: t.home.payOfferTitle,
            payOffer: t.home.payOffer,
            payPoolTitle: t.home.payPoolTitle,
            payPool: t.home.payPool,
            payGymTitle: t.home.payGymTitle,
            payGym: t.home.payGym,
            payGymConfirm: t.home.payGymConfirm,
            payPending: t.home.payPending,
            confirmedOffer: t.home.confirmedOffer,
            unavailable: t.home.unavailable,
            paymentClosed: t.home.paymentClosed,
            barTitle: t.home.cards.find((card) => card.path === "/menu")?.title ?? "",
            barCue: t.home.cards.find((card) => card.path === "/menu")?.text ?? "",
          }}
        />
      }
    />
  )
}

