"use client"

import { useEffect, useRef, useState } from "react"

import type { Dictionary } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"
import { checkOrderPayment, simulateOrderPayment, submitMenuOrder } from "@/modules/orders/actions"

export type BasketLine = {
  name: string
  label: string
  quantity: number
  price: number
}

export type MenuPick = {
  name: string
  label: string
  price: number
  kind: "DISH" | "DRINK"
}

export type OrderTable = { token: string; label: string }

export function OrderTray({
  lines,
  catalog,
  table,
  tableRejected,
  currency,
  copy,
  onChange,
  onTableLost,
  onClose,
}: {
  lines: BasketLine[]
  catalog: { dishes: MenuPick[]; drinks: MenuPick[] }
  table: OrderTable | null
  tableRejected: boolean
  currency: string
  copy: Dictionary["menu"]["order"]
  onChange: (lines: BasketLine[]) => void
  onTableLost: () => void
  onClose: () => void
}) {
  const [phone, setPhone] = useState("")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reference, setReference] = useState<string | null>(null)
  const [payment, setPayment] = useState<{ reference: string; order: string; phone: string; simulated: boolean; failed: boolean } | null>(null)
  const [more, setMore] = useState(false)
  const [kind, setKind] = useState<"DISH" | "DRINK">(() => (catalog.drinks.some((item) => item.name === lines[0]?.name) ? "DISH" : "DRINK"))
  const [query, setQuery] = useState("")
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const pool = (kind === "DISH" ? catalog.dishes : catalog.drinks).filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()))
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  useEffect(() => {
    if (lines.length === 0 && !reference) onCloseRef.current()
  }, [lines.length, reference])

  const waitingFor = payment && !payment.failed ? payment.reference : null
  const waitingOrder = payment?.order ?? null
  useEffect(() => {
    if (!waitingFor || !waitingOrder) return
    let stopped = false
    const timer = window.setInterval(async () => {
      const state = await checkOrderPayment(waitingFor)
      if (stopped || state === "pending") return
      if (state === "paid") {
        setPayment(null)
        setReference(waitingOrder)
        onChange([])
      } else {
        setPayment((current) => (current ? { ...current, failed: true } : current))
      }
    }, 4000)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [waitingFor, waitingOrder, onChange])

  async function simulate(outcome: "paid" | "failed") {
    if (!payment) return
    setPending(true)
    const state = await simulateOrderPayment(payment.reference, outcome)
    setPending(false)
    if (state === "paid") {
      setPayment(null)
      setReference(payment.order)
      onChange([])
    } else if (state === "failed" || state === null) {
      setPayment({ ...payment, failed: true })
    }
  }

  if (lines.length === 0 && !reference) return null

  async function send() {
    setPending(true)
    setError(null)
    const result = await submitMenuOrder({
      tableToken: table?.token ?? "",
      phone: table ? "" : phone,
      note,
      items: lines.map((line) => ({ name: line.name, quantity: line.quantity })),
    })
    setPending(false)
    if (!result.ok) {
      const errors = {
        empty: copy.errorEmpty,
        busy: copy.errorBusy,
        invalid: copy.errorInvalid,
        phone: copy.errorPhone,
        table: copy.errorTable,
        payment: copy.errorPayment,
        unavailable: copy.errorUnavailable,
      }
      if (result.error === "table") onTableLost()
      setError(errors[result.error])
      return
    }
    if (result.payment) {
      setPayment({ reference: result.payment.reference, order: result.reference, phone, simulated: result.payment.simulated, failed: false })
      return
    }
    setReference(result.reference)
    onChange([])
  }

  function change(name: string, delta: number) {
    onChange(
      lines.flatMap((line) => {
        if (line.name !== name) return [line]
        const quantity = line.quantity + delta
        return quantity > 0 ? [{ ...line, quantity }] : []
      }),
    )
  }

  function addPick(item: MenuPick) {
    const found = lines.find((line) => line.name === item.name)
    if (!found) {
      onChange([...lines, { name: item.name, label: item.label, quantity: 1, price: item.price }])
      return
    }
    onChange(lines.map((line) => (line.name === item.name ? { ...line, quantity: Math.min(12, line.quantity + 1) } : line)))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1e2a4a]/55 md:items-center md:p-6" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-title"
        onClick={(event) => event.stopPropagation()}
        className="flex h-[100dvh] w-full max-w-lg flex-col overflow-hidden bg-[#fffdf8] shadow-[0_40px_90px_-28px_rgba(30,42,74,0.6)] md:h-auto md:max-h-[min(42rem,92dvh)] md:rounded-[1.75rem]"
      >
        <span className="block h-1 shrink-0 bg-[#c9a44a]" />
        <div className="flex items-center justify-between gap-4 px-6 pt-5 md:px-7">
          <h2 id="order-title" className="font-display text-3xl tracking-tight text-[#1e2a4a]">
            {copy.basket}
          </h2>
          <button type="button" onClick={onClose} className="inline-flex h-11 cursor-pointer items-center rounded-full bg-[#f6f1e7] px-4 text-base text-[#1e2a4a]">
            {copy.close}
          </button>
        </div>
        {reference ? (
          <div className="px-5 py-6">
            <p className="font-display text-xl text-[#1e2a4a]">
              {copy.sent} {reference}
            </p>
          </div>
        ) : payment ? (
          <div className="grid gap-4 px-5 py-6 text-[#1e2a4a]" aria-live="polite">
            {payment.failed ? (
              <>
                <p className="font-display text-xl">{copy.payFailed}</p>
                <button type="button" onClick={() => setPayment(null)} className="h-14 w-full cursor-pointer rounded-full bg-[#3b6ba8] text-base text-[#fffdf8]">
                  {copy.retry}
                </button>
              </>
            ) : (
              <>
                <div>
                  <p className="font-display text-2xl tracking-tight">{copy.payTitle}</p>
                  <p className="mt-2 text-base leading-6 text-[#2c3344]">
                    {copy.payHint} <span className="whitespace-nowrap tabular-nums">{payment.phone}</span>. {copy.payHintEnd}
                  </p>
                </div>
                <p className="flex items-baseline justify-between rounded-2xl bg-[#f6f1e7] px-4 py-3 font-display text-xl">
                  <span>{copy.total}</span>
                  <span className="tabular-nums">
                    {formatXof(total)} <span className="font-sans text-[11px] text-[#1e2a4a]/45">{currency}</span>
                  </span>
                </p>
                <p className="flex items-center gap-2 text-sm text-[#5c6478]">
                  <span className="size-2 animate-pulse rounded-full bg-[#c9a44a]" />
                  {copy.payWaiting}
                </p>
                {payment.simulated ? (
                  <div className="grid gap-2 rounded-2xl border border-dashed border-[#1e2a4a]/25 p-3">
                    <p className="text-xs text-[#5c6478]">{copy.payTest}</p>
                    <button type="button" disabled={pending} onClick={() => void simulate("paid")} className="h-12 cursor-pointer rounded-full bg-[#3b6ba8] text-base text-[#fffdf8] disabled:opacity-60">
                      {copy.payTestOk}
                    </button>
                    <button type="button" disabled={pending} onClick={() => void simulate("failed")} className="h-12 cursor-pointer rounded-full border border-[#1e2a4a]/15 text-base disabled:opacity-60">
                      {copy.payTestKo}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-auto px-5 pb-4">
              <ul className="mt-4">
                {lines.map((line) => (
                  <li key={line.name} className="flex items-center justify-between gap-3 border-b border-[#1e2a4a]/10 py-3">
                    <span className="min-w-0">
                      <span className="block font-display text-xl leading-tight tracking-tight text-[#1e2a4a]">{line.label}</span>
                      <span className="text-xs text-[#5c6478] tabular-nums">
                        {formatXof(line.price)} {currency}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <button type="button" className="grid size-11 cursor-pointer place-items-center rounded-full bg-[#f6f1e7] text-xl text-[#1e2a4a]" onClick={() => change(line.name, -1)} aria-label={copy.remove}>
                        −
                      </button>
                      <span className="w-6 text-center text-base tabular-nums">{line.quantity}</span>
                      <button type="button" className="grid size-11 cursor-pointer place-items-center rounded-full bg-[#3b6ba8] text-xl text-[#fffdf8]" onClick={() => change(line.name, 1)} aria-label={copy.add}>
                        +
                      </button>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setMore((open) => !open)}
                  className="h-12 w-full cursor-pointer rounded-full border border-[#1e2a4a]/15 text-base text-[#1e2a4a]"
                  aria-expanded={more}
                >
                  {copy.more}
                </button>
                {more ? (
                  <div className="mt-3 rounded-2xl border border-[#1e2a4a]/10 p-3">
                    <p className="text-xs leading-5 text-[#5c6478]">{copy.moreHint}</p>
                    <div className="mt-3 flex gap-2">
                      <Filter pressed={kind === "DISH"} onClick={() => setKind("DISH")}>
                        {copy.dishes}
                      </Filter>
                      <Filter pressed={kind === "DRINK"} onClick={() => setKind("DRINK")}>
                        {copy.drinks}
                      </Filter>
                    </div>
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={copy.search}
                      className="mt-3 h-12 w-full rounded-xl border border-[#1e2a4a]/15 px-3 text-base"
                    />
                    <ul className="mt-2 max-h-52 overflow-auto">
                      {pool.map((item) => {
                        const current = lines.find((line) => line.name === item.name)
                        return (
                          <li key={item.name} className="flex items-center justify-between gap-3 border-b border-[#1e2a4a]/10 py-2">
                            <span className="min-w-0">
                              <span className="block truncate text-sm text-[#1e2a4a]">{item.label}</span>
                              <span className="text-xs text-[#5c6478] tabular-nums">
                                {formatXof(item.price)} {currency}
                              </span>
                            </span>
                            <button type="button" onClick={() => addPick(item)} aria-label={copy.add} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-[#3b6ba8] text-lg leading-none text-[#fffdf8]">
                              {current ? current.quantity : "+"}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>

              <form
                id="order-form"
                className="mt-5 grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  void send()
                }}
              >
                {table ? (
                  <div className="rounded-2xl bg-[#f6f1e7] px-4 py-3 text-[#1e2a4a]">
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="text-sm">{copy.table}</span>
                      <span className="font-display text-xl">{table.label}</span>
                    </p>
                    <p className="mt-1 text-sm text-[#5c6478]">{copy.onSiteHint}</p>
                  </div>
                ) : (
                  <div className="grid gap-3 rounded-2xl bg-[#f6f1e7] px-4 py-3 text-[#1e2a4a]">
                    <div>
                      <p className="font-display text-xl">{copy.remoteTitle}</p>
                      <p className="mt-1 text-sm leading-5 text-[#2c3344]">{copy.remoteHint}</p>
                      <p className="mt-1 text-sm leading-5 text-[#5c6478]">{tableRejected ? copy.errorTable : copy.remoteScan}</p>
                    </div>
                    <label className="grid gap-1 text-sm">
                      {copy.phone}
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        maxLength={30}
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="90 00 00 00"
                        className="h-12 rounded-xl border border-[#1e2a4a]/15 bg-[#fffdf8] px-3 text-base"
                      />
                    </label>
                  </div>
                )}
                <label className="grid gap-1 text-sm text-[#1e2a4a]">
                  {copy.note}
                  <input value={note} onChange={(event) => setNote(event.target.value)} className="h-12 rounded-xl border border-[#1e2a4a]/15 px-3 text-base" />
                </label>
                {error ? <p className="text-sm text-[#8a3a2a]">{error}</p> : null}
              </form>
            </div>
            <div className="shrink-0 border-t border-[#1e2a4a]/10 bg-[#fffdf8] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <p className="flex items-baseline justify-between font-display text-xl text-[#1e2a4a]">
                <span>{copy.total}</span>
                <span className="tabular-nums">
                  {formatXof(total)} <span className="font-sans text-[11px] text-[#1e2a4a]/45">{currency}</span>
                </span>
              </p>
              <p className="text-xs text-[#5c6478]">{copy.modelsNote}</p>
              <button form="order-form" type="submit" disabled={pending || count === 0} className="mt-3 h-14 w-full cursor-pointer rounded-full bg-[#3b6ba8] text-base text-[#fffdf8] disabled:cursor-not-allowed disabled:opacity-60">
                {table ? (pending ? copy.sending : copy.send) : pending ? copy.paying : copy.payWith}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function Filter({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-11 cursor-pointer rounded-full px-4 text-base ${pressed ? "bg-[#3b6ba8] text-[#fffdf8]" : "border border-[#1e2a4a]/15 text-[#1e2a4a]"}`}
    >
      {children}
    </button>
  )
}
