import Link from "next/link"

import type { Dictionary } from "@/i18n/dictionaries/fr"
import { formatXof } from "@/lib/money"
import type { PoolOfferCode } from "@/modules/offers/pool"

type Offer = { code: PoolOfferCode; name: string; amount: number }
type Copy = Dictionary["facilities"]["poolLife"]

const SCENES = [
  { key: "adult", offer: "ADULT", image: "/images/piscine/piscine-adulte.jpg" },
  { key: "child", offer: "CHILD", image: "/images/piscine/piscine-jeux.jpg" },
  { key: "friends", offer: "GROUP", image: "/images/piscine/piscine-amis.jpg" },
  { key: "family", offer: "GROUP", image: "/images/piscine/piscine-famille.jpg" },
  { key: "birthday", offer: "EVENT", image: "/images/piscine/piscine-anniversaire.jpg" },
  { key: "party", offer: "EVENT", image: "/images/piscine/piscine-fete.jpg" },
  { key: "team", offer: "EVENT", image: "/images/piscine/piscine-equipe.jpg" },
] as const

const BANDS: { id: "swim" | "together" | "events"; keys: (typeof SCENES)[number]["key"][]; grid: string }[] = [
  { id: "swim", keys: ["adult", "child"], grid: "sm:grid-cols-2" },
  { id: "together", keys: ["friends", "family"], grid: "sm:grid-cols-2" },
  { id: "events", keys: ["birthday", "party", "team"], grid: "md:grid-cols-3" },
]

export function PoolLife({
  offers,
  copy,
  currency,
  journeyHref,
}: {
  offers: Offer[]
  copy: Copy
  currency: string
  journeyHref: (code: PoolOfferCode) => string
}) {
  const byCode = new Map(offers.map((offer) => [offer.code, offer]))
  return (
    <section id="acces" className="border-t border-[#3b6ba8]/10 pt-12">
      <span className="block h-1 w-14 bg-[#c9a44a]" />
      <p className="mt-4 text-[11px] tracking-[0.22em] text-[#1e2a4a] uppercase">{copy.eyebrow}</p>
      <h2 className="mt-2 font-display text-4xl tracking-tight text-[#1e2a4a] md:text-5xl">{copy.title}</h2>
      <p className="mt-4 max-w-2xl text-base leading-7 text-[#1e2a4a]">{copy.lede}</p>

      {offers.length > 0 ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {offers.map((offer) => (
            <li key={offer.code}>
              <Link
                href={journeyHref(offer.code)}
                className="flex h-full flex-col rounded-2xl border border-[#3b6ba8]/10 bg-[#fffdf8] px-5 py-5 text-[#1e2a4a] transition hover:-translate-y-0.5 hover:border-[#c9a44a] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className="text-base">{offer.name}</span>
                <span className="mt-3 font-display text-3xl leading-none tracking-tight tabular-nums">
                  {formatXof(offer.amount)} <span className="font-sans text-sm">{currency}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {BANDS.map((band) => {
        const cards = SCENES.filter((scene) => band.keys.includes(scene.key) && byCode.has(scene.offer))
        if (cards.length === 0) return null
        return (
          <div key={band.id} className="mt-14">
            <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{copy[band.id]}</h3>
            {band.id === "together" ? <p className="mt-3 max-w-xl text-base leading-7 text-[#1e2a4a]">{copy.togetherNote}</p> : null}
            {band.id === "events" ? <p className="mt-3 max-w-xl text-base leading-7 text-[#1e2a4a]">{copy.eventsNote}</p> : null}
            <ul className={`mt-6 grid gap-5 ${band.grid}`}>
              {cards.map((scene) => {
                const offer = byCode.get(scene.offer)
                if (!offer) return null
                const sceneCopy = copy.scenes[scene.key]
                return (
                  <li key={scene.key}>
                    <Link
                      href={journeyHref(scene.offer)}
                      className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#3b6ba8]/10 bg-[#fffdf8] text-[#1e2a4a] transition hover:-translate-y-1 hover:border-[#c9a44a] hover:shadow-[0_24px_48px_-28px_rgba(59,107,168,0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <span className="relative block aspect-[4/3] overflow-hidden bg-[#3b6ba8]">
                        <img
                          src={scene.image}
                          alt=""
                          className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                        />
                      </span>
                      <span className="flex flex-1 flex-col px-5 pt-5 pb-6">
                        <span className="text-[11px] tracking-[0.16em] text-[#1e2a4a] uppercase">
                          {offer.name} · {formatXof(offer.amount)} {currency}
                        </span>
                        <span className="mt-2 font-display text-2xl leading-tight tracking-tight">{sceneCopy.title}</span>
                        <span className="mt-2 text-base leading-6">{sceneCopy.text}</span>
                        <span className="mt-auto inline-flex items-center gap-2 pt-4 text-base underline decoration-[#c9a44a] underline-offset-4">
                          {copy.choose}
                          <span aria-hidden className="transition group-hover:translate-x-1 motion-reduce:transition-none">
                            →
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
