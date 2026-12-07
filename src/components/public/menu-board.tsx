"use client"

import { useState, type ReactNode } from "react"

import { bbBeers, bbSoft, dishes, fastFood, houseDrinks, liquors, snbBeers, snbSoft, type CarteDish, type CarteDrink } from "@/content/carte"
import { pick, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"

export function MenuBoard({ lang, t, currency }: { lang: Locale; t: Dictionary["menu"]; currency: string }) {
  const [part, setPart] = useState<"restaurant" | "bar">("restaurant")
  return (
    <div>
      <div className="flex gap-3" role="tablist" aria-label={t.title}>
        <Tab pressed={part === "restaurant"} onClick={() => setPart("restaurant")}>
          {t.restaurant}
        </Tab>
        <Tab pressed={part === "bar"} onClick={() => setPart("bar")}>
          {t.bar}
        </Tab>
      </div>

      {part === "restaurant" ? (
        <section className="mt-10">
          <SectionTitle eyebrow={t.models} title={t.restaurant} text={t.restaurantText} />
          <DishGrid title={t.local} items={dishes} lang={lang} currency={currency} />
          <DishGrid title={t.fastFood} text={t.fastFoodText} items={fastFood} lang={lang} currency={currency} />
        </section>
      ) : (
        <section className="mt-10">
          <SectionTitle eyebrow={t.models} title={t.bar} text={t.barText} />
          <div className="mt-8 grid gap-4">
            <HouseCard title={t.bb} text={t.bbText} wide>
              <DrinkGroup title={t.bbBeers} drinks={bbBeers} lang={lang} currency={currency} />
              <DrinkGroup title={t.bbSoft} drinks={bbSoft} lang={lang} currency={currency} split />
            </HouseCard>
            <HouseCard title={t.snb} text={t.snbText}>
              <DrinkGroup title={t.snbBeers} drinks={snbBeers} lang={lang} currency={currency} />
              <DrinkGroup title={t.snbSoft} drinks={snbSoft} lang={lang} currency={currency} />
            </HouseCard>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <HouseCard title={t.house} text={t.houseText} single>
                <DrinkGroup drinks={houseDrinks} lang={lang} currency={currency} />
              </HouseCard>
              <HouseCard title={t.liquors} text={t.liquorsText} single>
                <DrinkGroup drinks={liquors} lang={lang} currency={currency} split />
              </HouseCard>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

function Tab({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={pressed}
      onClick={onClick}
      className={`inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-sm ${
        pressed ? "bg-[#1e2a4a] text-[#f6edd0]" : "border border-[#1e2a4a]/15 text-[#1e2a4a]"
      }`}
    >
      {children}
    </button>
  )
}

function DishGrid({
  title,
  text,
  items,
  lang,
  currency,
}: {
  title: string
  text?: string
  items: CarteDish[]
  lang: Locale
  currency: string
}) {
  return (
    <div className="mt-8">
      <h3 className="font-display text-2xl tracking-tight text-[#1e2a4a]">{title}</h3>
      {text ? <p className="mt-1 text-sm text-[#5c6478]">{text}</p> : null}
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((dish) => (
          <li key={dish.name}>
            <ItemCard
              image={dish.image}
              name={pick(lang, dish.name, dish.nameEn)}
              detail={pick(lang, dish.detail, dish.detailEn)}
              price={dish.price}
              currency={currency}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div>
      <p className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl tracking-tight text-[#1e2a4a] md:text-5xl">{title}</h2>
      {text ? <p className="mt-2 max-w-xl text-sm leading-6 text-[#5c6478]">{text}</p> : null}
    </div>
  )
}

function HouseCard({
  title,
  text,
  wide = false,
  single = false,
  children,
}: {
  title: string
  text?: string
  wide?: boolean
  single?: boolean
  children: ReactNode
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-[#1e2a4a]/10 bg-[#fffdf8]">
      <span className="block h-1 bg-[#c9a44a]" />
      <div className="px-5 py-5 md:px-8">
        <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{title}</h3>
        {text ? <p className="mt-1 max-w-xl text-sm leading-6 text-[#5c6478]">{text}</p> : null}
        <div className={single ? "mt-4" : `mt-6 grid gap-8 ${wide ? "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" : "lg:grid-cols-2"}`}>
          {children}
        </div>
      </div>
    </article>
  )
}

function DrinkGroup({
  title,
  drinks,
  lang,
  currency,
  split = false,
}: {
  title?: string
  drinks: CarteDrink[]
  lang: Locale
  currency: string
  split?: boolean
}) {
  return (
    <div>
      {title ? <h4 className="text-[11px] tracking-[0.16em] text-[#8a6a28] uppercase">{title}</h4> : null}
      <ul className={`${title ? "mt-3" : ""} ${split ? "grid gap-x-8 sm:grid-cols-2" : ""}`}>
        {drinks.map((drink) => (
          <li key={drink.name} className="flex items-baseline justify-between gap-4 border-b border-[#1e2a4a]/10 py-2.5">
            <span>
              <span className="block font-display text-lg leading-tight tracking-tight text-[#1e2a4a]">{pick(lang, drink.name, drink.nameEn)}</span>
              <span className="mt-0.5 block text-xs text-[#5c6478]">{pick(lang, drink.detail, drink.detailEn)}</span>
            </span>
            <span className="shrink-0 font-display text-lg tracking-tight text-[#1e2a4a] tabular-nums">
              {formatXof(drink.price)}
              <span className="ml-1.5 font-sans text-[11px] text-[#1e2a4a]/45">{currency}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ItemCard({
  image,
  name,
  detail,
  price,
  currency,
}: {
  image: string
  name: string
  detail: string
  price: number
  currency: string
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#1e2a4a]/10 bg-[#fffdf8]">
      <img src={image} alt="" className="h-44 w-full object-cover" />
      <div className="flex flex-1 flex-col px-3 py-3">
        <h3 className="font-display text-xl leading-tight tracking-tight text-[#1e2a4a]">{name}</h3>
        <p className="mt-1 text-xs leading-5 text-[#5c6478]">{detail}</p>
        <p className="mt-auto pt-3 font-display text-2xl tracking-tight text-[#1e2a4a] tabular-nums">
          {formatXof(price)}
          <span className="ml-1.5 font-sans text-[11px] text-[#1e2a4a]/45">{currency}</span>
        </p>
      </div>
    </article>
  )
}
