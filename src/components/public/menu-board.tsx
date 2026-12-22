"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"

import { pick, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"
import type { MenuHouse, MenuLine, PublishedMenu } from "@/modules/menu/types"

import { OrderTray, type BasketLine, type MenuPick, type OrderTable } from "./order-tray"

const TABLE_KEY = "horizon.table"

function savedTable(): OrderTable | null {
  if (typeof window === "undefined") return null
  try {
    const value = JSON.parse(window.sessionStorage.getItem(TABLE_KEY) ?? "null") as OrderTable | null
    return value && typeof value.token === "string" && typeof value.label === "string" ? value : null
  } catch {
    return null
  }
}

export function MenuBoard({
  lang,
  t,
  currency,
  menu,
  table: scanned,
  tableRejected,
}: {
  lang: Locale
  t: Dictionary["menu"]
  currency: string
  menu: PublishedMenu
  table: OrderTable | null
  tableRejected: boolean
}) {
  const [table, setTable] = useState<OrderTable | null>(() => scanned ?? (tableRejected ? null : savedTable()))
  useEffect(() => {
    if (scanned) window.sessionStorage.setItem(TABLE_KEY, JSON.stringify(scanned))
    else if (tableRejected) window.sessionStorage.removeItem(TABLE_KEY)
  }, [scanned, tableRejected])

  function forgetTable() {
    window.sessionStorage.removeItem(TABLE_KEY)
    setTable(null)
  }

  const [part, setPart] = useState<"restaurant" | "bar">("restaurant")
  const [lines, setLines] = useState<BasketLine[]>([])
  const [open, setOpen] = useState(false)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const catalog = useMemo(() => {
    const dish = (item: MenuLine): MenuPick => ({ name: item.name, label: pick(lang, item.name, item.nameEn), price: item.price, kind: "DISH" })
    const drink = (item: MenuLine): MenuPick => ({ name: item.name, label: pick(lang, item.name, item.nameEn), price: item.price, kind: "DRINK" })
    return {
      dishes: [...menu.families.flatMap((group) => group.items), ...(menu.sides?.items ?? [])].map(dish),
      drinks: menu.houses.flatMap((house) => house.groups.flatMap((group) => group.items)).map(drink),
    }
  }, [lang, menu])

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
      <p className="mt-4 max-w-xl text-base leading-6 text-[#2c3344]">{t.order.intro}</p>

      {part === "restaurant" ? (
        <section className="mt-6 md:mt-10">
          <SectionTitle eyebrow={t.models} title={t.restaurant} text={t.restaurantText} />
          <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {menu.families.map((group) => (
              <button key={group.id} type="button" onClick={() => jump(`carte-${group.id}`)} className="shrink-0 cursor-pointer rounded-full border border-[#1e2a4a]/15 bg-[#fffdf8] px-3 py-2 text-sm text-[#1e2a4a]">
                {pick(lang, group.title, group.titleEn)}
              </button>
            ))}
            {menu.sides ? (
              <button type="button" onClick={() => jump("carte-side")} className="shrink-0 cursor-pointer rounded-full border border-[#1e2a4a]/15 bg-[#fffdf8] px-3 py-2 text-sm text-[#1e2a4a]">
                {pick(lang, menu.sides.title, menu.sides.titleEn)}
              </button>
            ) : null}
          </div>
          <div className="mt-5 overflow-hidden rounded-[1.75rem] bg-[#fffdf8] shadow-[0_30px_70px_-42px_rgba(30,42,74,0.6)] ring-1 ring-[#1e2a4a]/10">
            <div className="h-1.5 bg-[#3b6ba8]" />
            <div className="h-1 bg-[#c9a44a]" />
            <div className="grid gap-3 p-3 lg:grid-cols-2 lg:gap-4 lg:p-4">
              {menu.families.map((group) => (
                <Family
                  key={group.id}
                  id={`carte-${group.id}`}
                  cover={group.cover}
                  title={pick(lang, group.title, group.titleEn)}
                  text={pick(lang, group.text, group.textEn)}
                  items={group.items}
                  lang={lang}
                  currency={currency}
                  addLabel={t.order.add}
                  moreLabel={t.more}
                  lessLabel={t.less}
                  onAdd={add}
                />
              ))}
            </div>
            {menu.sides ? (
              <article id="carte-side" className="scroll-mt-28 border-t border-[#1e2a4a]/10 px-5 py-6 md:px-8">
                <h3 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{pick(lang, menu.sides.title, menu.sides.titleEn)}</h3>
                <span className="mt-2 block h-0.5 w-12 bg-[#c9a44a]" />
                <p className="mt-2 max-w-xl text-base leading-6 text-[#2c3344]">{pick(lang, menu.sides.text, menu.sides.textEn)}</p>
                <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
                  {menu.sides.items.map((dish) => (
                    <SideChip key={dish.name} dish={dish} lang={lang} currency={currency} addLabel={t.order.add} onAdd={add} />
                  ))}
                </ul>
              </article>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="mt-6 md:mt-10">
          <SectionTitle eyebrow={t.models} title={t.bar} text={t.barText} />
          <div className="mt-8 grid gap-4">{barRows(menu.houses, lang, currency, t.order.add, add)}</div>
        </section>
      )}
      {count > 0 && !open ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#f3e6b2] bg-[#3b6ba8] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setOpen(true)} className="flex h-12 w-full cursor-pointer items-center justify-between text-base text-[#fffdf8]">
            <span>
              {t.order.resume} · {count}
            </span>
            <span className="tabular-nums">
              {formatXof(total)} {currency}
            </span>
          </button>
        </div>
      ) : null}
      {open ? (
        <OrderTray
          lines={lines}
          catalog={catalog}
          table={table}
          tableRejected={tableRejected}
          currency={currency}
          copy={t.order}
          locale={lang}
          onChange={setLines}
          onTableLost={forgetTable}
          onClose={() => setOpen(false)}
        />
      ) : null}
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
        pressed ? "bg-[#3b6ba8] text-[#fffdf8]" : "border border-[#1e2a4a]/15 text-[#1e2a4a]"
      }`}
    >
      {children}
    </button>
  )
}

function jump(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
}

function Family({
  id,
  cover,
  title,
  text,
  items,
  lang,
  currency,
  addLabel,
  moreLabel,
  lessLabel,
  onAdd,
}: {
  id: string
  cover: string
  title: string
  text: string
  items: MenuLine[]
  lang: Locale
  currency: string
  addLabel: string
  moreLabel: string
  lessLabel: string
  onAdd: (name: string, label: string, price: number) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const preview = 5
  const visible = expanded || items.length <= preview ? items : items.slice(0, preview)
  return (
    <article id={id} className="scroll-mt-28">
      <div className="relative h-52 overflow-hidden rounded-2xl md:h-64">
        <img src={cover} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#1e2a4a]/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-4 md:px-7">
          <h3 className="font-display text-4xl tracking-tight text-white [text-shadow:0_1px_10px_rgb(30_42_74)]">{title}</h3>
          <span className="mt-2 block h-0.5 w-12 bg-[#c9a44a]" />
          <p className="mt-2 max-w-sm text-base leading-6 text-white [text-shadow:0_1px_8px_rgb(30_42_74)]">{text}</p>
        </div>
      </div>
      <ul className="px-5 py-2 md:px-7">
        {visible.map((dish) => (
          <DishLine key={dish.name} dish={dish} lang={lang} currency={currency} addLabel={addLabel} onAdd={onAdd} />
        ))}
      </ul>
      {items.length > preview ? (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="cursor-pointer px-5 pb-4 text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4 md:px-7">
          {expanded ? lessLabel : moreLabel}
        </button>
      ) : null}
    </article>
  )
}

function SideChip({
  dish,
  lang,
  currency,
  addLabel,
  onAdd,
}: {
  dish: MenuLine
  lang: Locale
  currency: string
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
}) {
  const label = pick(lang, dish.name, dish.nameEn)
  return (
    <li className="flex flex-col items-center text-center">
      <img src={dish.image} alt="" className="size-24 rounded-full object-cover ring-2 ring-[#c9a44a] ring-offset-2 ring-offset-[#fffdf8] md:size-28" />
      <span className="mt-3 font-display text-lg leading-tight tracking-tight text-[#1e2a4a]">{label}</span>
      <span className="mt-1 font-display text-base tabular-nums text-[#1e2a4a]">
        {formatXof(dish.price)} <span className="text-sm text-[#1e2a4a]">{currency}</span>
      </span>
      <span className="mt-3">
        <PlusButton label={addLabel} onClick={() => onAdd(dish.name, label, dish.price)} />
      </span>
    </li>
  )
}

function DishLine({
  dish,
  lang,
  currency,
  addLabel,
  onAdd,
}: {
  dish: MenuLine
  lang: Locale
  currency: string
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
}) {
  const label = pick(lang, dish.name, dish.nameEn)
  return (
    <li className="flex items-center gap-3 border-b border-[#1e2a4a]/8 py-3.5 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-3">
          <span className="font-display text-lg leading-tight tracking-tight text-[#1e2a4a]">{label}</span>
          <span className="mb-1 hidden h-0 min-w-4 flex-1 border-b border-dotted border-[#c9a44a]/80 sm:block" aria-hidden />
          <span className="shrink-0 font-display text-lg tracking-tight text-[#1e2a4a] tabular-nums">
            {formatXof(dish.price)} <span className="text-sm text-[#1e2a4a]">{currency}</span>
          </span>
        </span>
        <span className="mt-0.5 block text-base leading-6 text-[#2c3344]">{pick(lang, dish.detail, dish.detailEn)}</span>
      </span>
      <PlusButton label={addLabel} onClick={() => onAdd(dish.name, label, dish.price)} />
    </li>
  )
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div>
      <p className="text-sm tracking-[0.14em] text-[#1e2a4a] uppercase">{eyebrow}</p>
      <h2 className="mt-2 font-display text-2xl tracking-tight text-[#1e2a4a] md:text-5xl">{title}</h2>
      {text ? <p className="mt-2 max-w-xl text-base leading-6 text-[#2c3344]">{text}</p> : null}
    </div>
  )
}

function barRows(
  houses: MenuHouse[],
  lang: Locale,
  currency: string,
  addLabel: string,
  onAdd: (name: string, label: string, price: number) => void,
) {
  const rows: ReactNode[] = []
  let pair: MenuHouse[] = []
  const flush = () => {
    if (pair.length === 0) return
    const batch = pair
    pair = []
    rows.push(
      <div key={batch.map((house) => house.id).join("-")} className="grid items-start gap-4 lg:grid-cols-2">
        {batch.map((house) => houseCard(house, lang, currency, addLabel, onAdd, true))}
      </div>,
    )
  }
  for (const house of houses) {
    if (house.wide || house.groups.length > 1) {
      flush()
      rows.push(houseCard(house, lang, currency, addLabel, onAdd, house.groups.length < 2))
    } else {
      pair.push(house)
      if (pair.length === 2) flush()
    }
  }
  flush()
  return rows
}

function houseCard(
  house: MenuHouse,
  lang: Locale,
  currency: string,
  addLabel: string,
  onAdd: (name: string, label: string, price: number) => void,
  single: boolean,
) {
  return (
    <HouseCard key={house.id} title={pick(lang, house.title, house.titleEn)} text={pick(lang, house.text, house.textEn)} wide={house.wide} single={single}>
      {house.groups.map((group) => (
        <DrinkGroup
          key={group.id}
          title={group.heading ? pick(lang, group.title, group.titleEn) : undefined}
          drinks={group.items}
          lang={lang}
          currency={currency}
          split={group.split}
          addLabel={addLabel}
          onAdd={onAdd}
        />
      ))}
    </HouseCard>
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
        {text ? <p className="mt-1 max-w-xl text-base leading-6 text-[#2c3344]">{text}</p> : null}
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
  drinks: MenuLine[]
  lang: Locale
  currency: string
  split?: boolean
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
}) {
  return (
    <div>
      {title ? <h4 className="text-sm tracking-[0.14em] text-[#1e2a4a] uppercase">{title}</h4> : null}
      <ul className={`${title ? "mt-3" : ""} ${split ? "md:grid md:grid-cols-2 md:gap-x-8" : ""}`}>
        {drinks.map((drink) => {
          const label = pick(lang, drink.name, drink.nameEn)
          return (
            <li key={drink.name} className="flex items-center gap-3 border-b border-[#1e2a4a]/10 py-3">
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-3">
                  <span className="font-display text-lg leading-tight tracking-tight text-[#1e2a4a]">{label}</span>
                  <span className="mb-1 hidden h-0 min-w-4 flex-1 border-b border-dotted border-[#c9a44a]/80 sm:block" aria-hidden />
                  <span className="shrink-0 font-display text-lg tracking-tight text-[#1e2a4a] tabular-nums">
                    {formatXof(drink.price)} <span className="text-sm text-[#1e2a4a]">{currency}</span>
                  </span>
                </span>
                <span className="mt-0.5 block text-base leading-6 text-[#2c3344]">{pick(lang, drink.detail, drink.detailEn)}</span>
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
    <button type="button" onClick={onClick} aria-label={label} className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-[#3b6ba8] text-2xl leading-none text-[#fffdf8]">
      +
    </button>
  )
}

