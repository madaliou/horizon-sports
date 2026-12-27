"use client"

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"

import { pick, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"
import type { MenuHouse, MenuLine, PublishedMenu } from "@/modules/menu/types"

import { cancelClass, SiteDialog } from "@/components/site-dialog"

import { OrderTray, type BasketLine, type MenuPick, type OrderTable } from "./order-tray"

const TABLE_KEY = "horizon.table"
const BASKET_KEY = "horizon.basket"

const NO_LINES: BasketLine[] = []
let basketCache: BasketLine[] | null = null
const basketListeners = new Set<() => void>()

function emptyBasket() {
  return NO_LINES
}

function basketSnapshot() {
  basketCache ??= savedBasket()
  return basketCache
}

function subscribeBasket(listener: () => void) {
  basketListeners.add(listener)
  return () => {
    basketListeners.delete(listener)
  }
}

/** Remplace le panier et le garde pour la durée de la visite (session du navigateur). */
function setBasket(next: BasketLine[] | ((current: BasketLine[]) => BasketLine[])) {
  const lines = typeof next === "function" ? next(basketSnapshot()) : next
  basketCache = lines
  if (lines.length > 0) window.sessionStorage.setItem(BASKET_KEY, JSON.stringify(lines))
  else window.sessionStorage.removeItem(BASKET_KEY)
  basketListeners.forEach((listener) => listener())
}

function savedBasket(): BasketLine[] {
  if (typeof window === "undefined") return []
  try {
    const value = JSON.parse(window.sessionStorage.getItem(BASKET_KEY) ?? "[]") as unknown
    if (!Array.isArray(value)) return []
    return value.filter(
      (line): line is BasketLine =>
        !!line && typeof line.name === "string" && typeof line.label === "string" && Number.isInteger(line.quantity) && line.quantity > 0 && typeof line.price === "number",
    )
  } catch {
    return []
  }
}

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
  const lines = useSyncExternalStore(subscribeBasket, basketSnapshot, emptyBasket)
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState<{ name: string; label: string; price: number; quantity: number } | null>(null)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const catalog = useMemo(() => {
    const dish = (item: MenuLine): MenuPick => ({ name: item.name, label: pick(lang, item.name, item.nameEn), price: item.price, kind: "DISH" })
    const drink = (item: MenuLine): MenuPick => ({ name: item.name, label: pick(lang, item.name, item.nameEn), price: item.price, kind: "DRINK" })
    return {
      dishes: [...menu.families.flatMap((group) => group.items), ...(menu.sides?.items ?? [])].map(dish),
      drinks: menu.houses.flatMap((house) => house.groups.flatMap((group) => group.items)).map(drink),
    }
  }, [lang, menu])

  function askAdd(name: string, label: string, price: number) {
    setChoice({ name, label, price, quantity: 1 })
  }

  function confirmAdd() {
    if (!choice) return
    setBasket((current) => {
      const found = current.find((line) => line.name === choice.name)
      if (!found) return [...current, { name: choice.name, label: choice.label, quantity: choice.quantity, price: choice.price }]
      return current.map((line) => (line.name === choice.name ? { ...line, quantity: Math.min(12, line.quantity + choice.quantity) } : line))
    })
    setChoice(null)
  }

  function qtyOf(name: string) {
    return lines.find((line) => line.name === name)?.quantity ?? 0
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
                  onAdd={askAdd}
                  qtyOf={qtyOf}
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
                    <SideChip key={dish.name} dish={dish} lang={lang} currency={currency} addLabel={t.order.add} onAdd={askAdd} qty={qtyOf(dish.name)} />
                  ))}
                </ul>
              </article>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="mt-6 md:mt-10">
          <SectionTitle eyebrow={t.models} title={t.bar} text={t.barText} />
          <div className="mt-8 grid gap-4">{barRows(menu.houses, lang, currency, t.order.add, askAdd, qtyOf)}</div>
        </section>
      )}
      {count > 0 && !open && !choice ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pointer-events-auto flex h-14 w-full max-w-md cursor-pointer items-center justify-between gap-4 rounded-full bg-[#1e2a4a] px-6 text-[#fffdf8] shadow-[0_18px_40px_-12px_rgba(30,42,74,0.75)] ring-1 ring-[#c9a44a]/50"
          >
            <span className="min-w-0 truncate text-base">
              {count} {count > 1 ? t.order.items : t.order.item}
              <span className="text-[#f3e6b2]"> · {t.order.resume}</span>
            </span>
            <span className="shrink-0 font-display text-lg tabular-nums">
              {formatXof(total)} <span className="font-sans text-[11px] text-[#f3e6b2]">{currency}</span>
            </span>
          </button>
        </div>
      ) : null}
      {choice ? (
        <AddConfirm
          pick={choice}
          currency={currency}
          copy={t.order}
          onQuantity={(quantity) => setChoice({ ...choice, quantity })}
          onConfirm={confirmAdd}
          onClose={() => setChoice(null)}
        />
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
          onChange={setBasket}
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
  qtyOf,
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
  qtyOf: (name: string) => number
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
          <DishLine key={dish.name} dish={dish} lang={lang} currency={currency} addLabel={addLabel} onAdd={onAdd} qty={qtyOf(dish.name)} />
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
  qty,
}: {
  dish: MenuLine
  lang: Locale
  currency: string
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
  qty: number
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
        <PlusButton label={addLabel} onClick={() => onAdd(dish.name, label, dish.price)} qty={qty} />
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
  qty,
}: {
  dish: MenuLine
  lang: Locale
  currency: string
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
  qty: number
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
      <PlusButton label={addLabel} onClick={() => onAdd(dish.name, label, dish.price)} qty={qty} />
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
  qtyOf: (name: string) => number,
) {
  const rows: ReactNode[] = []
  let pair: MenuHouse[] = []
  const flush = () => {
    if (pair.length === 0) return
    const batch = pair
    pair = []
    rows.push(
      <div key={batch.map((house) => house.id).join("-")} className="grid items-start gap-4 lg:grid-cols-2">
        {batch.map((house) => houseCard(house, lang, currency, addLabel, onAdd, qtyOf, true))}
      </div>,
    )
  }
  for (const house of houses) {
    if (house.wide || house.groups.length > 1) {
      flush()
      rows.push(houseCard(house, lang, currency, addLabel, onAdd, qtyOf, house.groups.length < 2))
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
  qtyOf: (name: string) => number,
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
          qtyOf={qtyOf}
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
  qtyOf,
}: {
  title?: string
  drinks: MenuLine[]
  lang: Locale
  currency: string
  split?: boolean
  addLabel: string
  onAdd: (name: string, label: string, price: number) => void
  qtyOf: (name: string) => number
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
              <PlusButton label={addLabel} onClick={() => onAdd(drink.name, label, drink.price)} qty={qtyOf(drink.name)} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function PlusButton({ label, onClick, qty }: { label: string; onClick: () => void; qty: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`grid size-12 shrink-0 cursor-pointer place-items-center rounded-full text-xl leading-none ${
        qty > 0 ? "bg-[#1e2a4a] text-[#fffdf8] ring-2 ring-[#c9a44a]" : "bg-[#3b6ba8] text-2xl text-[#fffdf8]"
      }`}
    >
      {qty > 0 ? qty : "+"}
    </button>
  )
}

function AddConfirm({
  pick,
  currency,
  copy,
  onQuantity,
  onConfirm,
  onClose,
}: {
  pick: { name: string; label: string; price: number; quantity: number }
  currency: string
  copy: Dictionary["menu"]["order"]
  onQuantity: (quantity: number) => void
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <SiteDialog title={copy.confirmAdd} onClose={onClose}>
      <div className="mt-5 rounded-2xl bg-[#f6f1e7] px-4 py-4">
        <p className="font-display text-2xl leading-tight text-[#1e2a4a]">{pick.label}</p>
        <p className="mt-1 font-display text-xl tabular-nums text-[#1e2a4a]">
          {formatXof(pick.price)} <span className="font-sans text-sm text-[#1e2a4a]/50">{currency}</span>
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            aria-label={copy.decrease}
            disabled={pick.quantity <= 1}
            onClick={() => onQuantity(Math.max(1, pick.quantity - 1))}
            className="grid size-11 cursor-pointer place-items-center rounded-full bg-[#fffdf8] text-xl text-[#1e2a4a] disabled:opacity-40"
          >
            −
          </button>
          <span className="w-8 text-center text-lg tabular-nums">{pick.quantity}</span>
          <button
            type="button"
            aria-label={copy.increase}
            disabled={pick.quantity >= 12}
            onClick={() => onQuantity(Math.min(12, pick.quantity + 1))}
            className="grid size-11 cursor-pointer place-items-center rounded-full bg-[#3b6ba8] text-xl text-[#fffdf8] disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button type="button" onClick={onClose} className={cancelClass}>
          {copy.cancelAdd}
        </button>
        <button type="button" onClick={onConfirm} className="inline-flex h-12 cursor-pointer items-center rounded-full bg-[#3b6ba8] px-5 text-base text-[#fffdf8]">
          {copy.confirmAddAction}
        </button>
      </div>
    </SiteDialog>
  )
}
