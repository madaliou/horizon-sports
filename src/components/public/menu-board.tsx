"use client"

import { useMemo, useState, type ReactNode } from "react"

import { bbBeers, bbSoft, dishes, fastFood, houseDrinks, liquors, snbBeers, snbSoft, type CarteDish, type CarteDrink } from "@/content/carte"
import { pick, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"

import { OrderTray, type BasketLine, type MenuPick } from "./order-tray"

export function MenuBoard({ lang, t, currency }: { lang: Locale; t: Dictionary["menu"]; currency: string }) {
  const [part, setPart] = useState<"restaurant" | "bar">("restaurant")
  const [lines, setLines] = useState<BasketLine[]>([])
  const [open, setOpen] = useState(false)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const catalog = useMemo(() => {
    const dish = (item: CarteDish): MenuPick => ({ name: item.name, label: pick(lang, item.name, item.nameEn), price: item.price, kind: "DISH" })
    const drink = (item: CarteDrink): MenuPick => ({ name: item.name, label: pick(lang, item.name, item.nameEn), price: item.price, kind: "DRINK" })
    return {
      dishes: [...dishes, ...fastFood].map(dish),
      drinks: [...bbBeers, ...bbSoft, ...snbBeers, ...snbSoft, ...houseDrinks, ...liquors].map(drink),
    }
  }, [lang])

  function add(name: string, label: string, price: number) {
    setLines([{ name, label, quantity: 1, price }])
    setOpen(true)
  }

  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)

  return (
    <div className="pb-28">
      <div className="sticky top-[4.5rem] z-30 -mx-5 border-b border-[#1e2a4a]/10 bg-[#f6f1e7]/95 px-5 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0">
        <div className="grid grid-cols-2 gap-2 md:flex" role="tablist" aria-label={t.title}>
          <Tab pressed={part === "restaurant"} onClick={() => setPart("restaurant")}>
            {t.restaurant}
          </Tab>
          <Tab pressed={part === "bar"} onClick={() => setPart("bar")}>
            {t.bar}
          </Tab>
        </div>
      </div>
      <p className="mt-4 max-w-xl text-sm leading-6 text-[#5c6478]">{t.order.intro}</p>

      {part === "restaurant" ? (
        <section className="mt-6 md:mt-10">
          <SectionTitle eyebrow={t.models} title={t.restaurant} text={t.restaurantText} />
          <DishGrid title={t.local} items={dishes} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
          <DishGrid title={t.fastFood} text={t.fastFoodText} items={fastFood} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
        </section>
      ) : (
        <section className="mt-6 md:mt-10">
          <SectionTitle eyebrow={t.models} title={t.bar} text={t.barText} />
          <div className="mt-8 grid gap-4">
            <HouseCard title={t.bb} text={t.bbText} wide>
              <DrinkGroup title={t.bbBeers} drinks={bbBeers} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
              <DrinkGroup title={t.bbSoft} drinks={bbSoft} lang={lang} currency={currency} split addLabel={t.order.add} onAdd={add} />
            </HouseCard>
            <HouseCard title={t.snb} text={t.snbText}>
              <DrinkGroup title={t.snbBeers} drinks={snbBeers} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
              <DrinkGroup title={t.snbSoft} drinks={snbSoft} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
            </HouseCard>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <HouseCard title={t.house} text={t.houseText} single>
                <DrinkGroup drinks={houseDrinks} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
              </HouseCard>
              <HouseCard title={t.liquors} text={t.liquorsText} single>
                <DrinkGroup drinks={liquors} lang={lang} currency={currency} split addLabel={t.order.add} onAdd={add} />
              </HouseCard>
            </div>
          </div>
        </section>
      )}
      {count > 0 && !open ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#f3e6b2] bg-[#1e2a4a] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setOpen(true)} className="flex h-12 w-full cursor-pointer items-center justify-between text-base text-[#f6edd0]">
            <span>
              {t.order.resume} · {count}
            </span>
            <span className="tabular-nums">
              {formatXof(total)} {currency}
            </span>
          </button>
        </div>
      ) : null}
      {open ? <OrderTray lines={lines} catalog={catalog} currency={currency} copy={t.order} onChange={setLines} onClose={() => setOpen(false)} /> : null}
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
      className={`inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full px-4 text-base md:h-9 md:w-auto md:text-sm ${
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
  addLabel,
  onAdd,
}: {
  title: string
  text?: string
  items: CarteDish[]
  lang: Locale
  currency: string
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
}) {
  return (
    <div className="mt-8">
      <h3 className="font-display text-2xl tracking-tight text-[#1e2a4a]">{title}</h3>
      {text ? <p className="mt-1 text-sm text-[#5c6478]">{text}</p> : null}
      <ul className="mt-3 divide-y divide-[#1e2a4a]/10 md:mt-4 md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 lg:grid-cols-4">
        {items.map((dish) => {
          const label = pick(lang, dish.name, dish.nameEn)
          const detail = pick(lang, dish.detail, dish.detailEn)
          return (
            <li key={dish.name}>
              <div className="flex items-center gap-3 py-3 md:hidden">
                <img src={dish.image} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight tracking-tight text-[#1e2a4a]">{label}</span>
                  <span className="mt-1 block text-sm text-[#5c6478] tabular-nums">
                    {formatXof(dish.price)} {currency}
                  </span>
                </span>
                <PlusButton label={addLabel} onClick={() => onAdd(dish.name, label, dish.price)} />
              </div>
              <div className="hidden md:block">
                <ItemCard image={dish.image} name={label} detail={detail} price={dish.price} currency={currency} addLabel={addLabel} onAdd={() => onAdd(dish.name, label, dish.price)} />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div>
      <p className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase">{eyebrow}</p>
      <h2 className="mt-2 font-display text-2xl tracking-tight text-[#1e2a4a] md:text-5xl">{title}</h2>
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
        <h3 className="font-display text-2xl tracking-tight text-[#1e2a4a] md:text-3xl">{title}</h3>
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
  addLabel,
  onAdd,
}: {
  title?: string
  drinks: CarteDrink[]
  lang: Locale
  currency: string
  split?: boolean
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
}) {
  return (
    <div>
      {title ? <h4 className="text-[11px] tracking-[0.16em] text-[#8a6a28] uppercase">{title}</h4> : null}
      <ul className={`${title ? "mt-3" : ""} ${split ? "md:grid md:grid-cols-2 md:gap-x-8" : ""}`}>
        {drinks.map((drink) => {
          const label = pick(lang, drink.name, drink.nameEn)
          return (
            <li key={drink.name} className="flex items-center justify-between gap-3 border-b border-[#1e2a4a]/10 py-3">
              <span className="min-w-0">
                <span className="block font-display text-lg leading-tight tracking-tight text-[#1e2a4a]">{label}</span>
                <span className="mt-0.5 block text-sm text-[#5c6478]">
                  {pick(lang, drink.detail, drink.detailEn)} · {formatXof(drink.price)} {currency}
                </span>
              </span>
              <PlusButton label={addLabel} onClick={() => onAdd(drink.name, label, drink.price)} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function PlusButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-[#1e2a4a] text-2xl leading-none text-[#f6edd0]">
      +
    </button>
  )
}

function ItemCard({
  image,
  name,
  detail,
  price,
  currency,
  addLabel,
  onAdd,
}: {
  image: string
  name: string
  detail: string
  price: number
  currency: string
  addLabel: string
  onAdd: () => void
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
        <button type="button" onClick={onAdd} className="mt-3 h-11 cursor-pointer rounded-full bg-[#1e2a4a] text-sm text-[#f6edd0]">
          {addLabel}
        </button>
      </div>
    </article>
  )
}
