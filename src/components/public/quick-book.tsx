"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { formatXof } from "@/lib/money"
import { Icon } from "./facility-icons"
import { confirmPitch } from "@/modules/bookings/confirm"
import { confirmOffer } from "@/modules/bookings/confirm-offer"
import { BOOKING_HORIZON_DAYS, SLOT_MINUTES } from "@/modules/bookings/slots"

type Offer = { code: string; name: string; price: number; detail: string; group?: "session" | "plan" }
type PitchDraft = { kind: "pitch"; slug: string; path: string; name: string; day: Date; minutes: number }
type OfferDraft = { kind: "offer"; place: "gym" | "pool"; code: string; label: string }

export function QuickBook({
  pitches,
  busy,
  offers,
  currency,
  initialMode = "pitch",
  initialCode = null,
  initialPitch = 0,
  anchor = false,
  locale,
  labels,
}: {
  pitches: { name: string; path: string; slug: string; price: number | null }[]
  busy: { path: string; start: string; end: string }[]
  offers: { gym: Offer[]; pool: Offer[] }
  currency: string
  initialMode?: "pitch" | "gym" | "pool"
  initialCode?: string | null
  initialPitch?: number
  anchor?: boolean
  locale: "fr" | "en"
  labels: {
    quick: string
    section: string
    pitches: string
    pitch: string
    date: string
    time: string
    today: string
    tomorrow: string
    slotLength: string
    reserve: string
    priceFollows: string
    locksAfterPay: string
    payTitle: string
    payText: string
    guestName: string
    guestPhone: string
    payConfirm: string
    close: string
    taken: string
    closed: string
    badContact: string
    confirmed: string
    reference: string
    downloadReceipt: string
    referenceHint: string
    findReceipt: string
    free: string
    reserved: string
    pickDay: string
    noSlots: string
    previousMonth: string
    nextMonth: string
    oneFree: string
    manyFree: string
    oneReserved: string
    manyReserved: string
    book: string
    note: string
    past: string
    empty: string
    journey: string
    journeyPitch: string
    journeyGym: string
    journeyPool: string
    gymShort: string
    poolShort: string
    subscribe: string
    bySession: string
    byPlan: string
    payOfferTitle: string
    payOffer: string
    confirmedOffer: string
    unavailable: string
  }
}) {
  const router = useRouter()
  const [now, setNow] = useState<Date | null>(null)
  const [cursor, setCursor] = useState<{ year: number; month: number } | null>(null)
  const [mode, setMode] = useState<"pitch" | "gym" | "pool">(initialMode)
  const [offerCode, setOfferCode] = useState<string | null>(initialCode)
  const [pitch, setPitch] = useState(0)
  const [dayIso, setDayIso] = useState<string | null>(null)
  const [hour, setHour] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [payError, setPayError] = useState("")
  const [reference, setReference] = useState<string | null>(null)
  const [extra, setExtra] = useState<{ path: string; start: string; end: string }[]>([])
  const [draft, setDraft] = useState<PitchDraft | OfferDraft | null>(null)
  const intl = locale === "en" ? "en-GB" : "fr-FR"
  const reloadHandled = useRef(false)
  const awaitingCleanUrl = useRef(false)

  useEffect(() => {
    const current = new Date()
    setNow(current)
    setCursor({ year: current.getFullYear(), month: current.getMonth() })
  }, [])

  useEffect(() => {
    const reset = () => {
      setMode("pitch")
      setOfferCode(null)
      setPitch(0)
      setDayIso(null)
      setHour(null)
      setError("")
    }
    window.addEventListener("horizon:reset-booking", reset)
    return () => window.removeEventListener("horizon:reset-booking", reset)
  }, [])

  useLayoutEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
    if (nav?.type === "reload" && !reloadHandled.current) {
      reloadHandled.current = true
      setMode("pitch")
      setOfferCode(null)
      setPitch(0)
      setDayIso(null)
      setHour(null)
      const url = new URL(window.location.href)
      const dirty = ["parcours", "formule", "terrain"].some((key) => url.searchParams.has(key)) || url.hash.length > 0
      if (dirty) {
        awaitingCleanUrl.current = true
        url.searchParams.delete("parcours")
        url.searchParams.delete("formule")
        url.searchParams.delete("terrain")
        url.hash = ""
        router.replace(`${url.pathname}${url.search}`, { scroll: false })
      }
      return
    }
    if (awaitingCleanUrl.current) {
      if (initialMode !== "pitch" || anchor) return
      awaitingCleanUrl.current = false
    }
    setMode(initialMode)
    setOfferCode(initialMode === "pitch" ? null : initialCode)
    if (initialMode === "pitch") setPitch(initialPitch)
    if (!anchor) return
    document.getElementById("reserver")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [initialMode, initialCode, initialPitch, anchor, router])

  if (pitches.length === 0 && offers.gym.length === 0 && offers.pool.length === 0) {
    return <p className="mt-8 max-w-md text-sm leading-6 text-muted">{labels.empty}</p>
  }

  const chosen = pitches[pitch]
  const day = dayIso ? parseIso(dayIso) : null
  const hours = now && day ? openHours(day) : []
  const cells = cursor ? monthCells(cursor.year, cursor.month) : []
  const horizon = now ? addDays(startOfDay(now), BOOKING_HORIZON_DAYS) : null

  function openHours(target: Date) {
    if (!now) return []
    return SLOT_MINUTES.filter((item) => atMinutes(target, item).getTime() > now.getTime())
  }

  function overlaps(path: string, start: Date, end: Date) {
    return [...busy, ...extra].some((item) => item.path === path && new Date(item.start) < end && new Date(item.end) > start)
  }

  function chooseDay(next: Date) {
    const iso = isoDay(next)
    setDayIso(iso)
    setError("")
    const stillOpen = openHours(next)
    if (hour !== null && (!stillOpen.includes(hour) || (chosen && overlaps(chosen.path, atMinutes(next, hour), atMinutes(next, hour + 90))))) {
      setHour(null)
    }
  }

  function submit() {
    if (mode !== "pitch") {
      const list = mode === "gym" ? offers.gym : offers.pool
      const offer = list.find((item) => item.code === offerCode)
      if (!offer) return
      const place = mode === "gym" ? labels.gymShort : labels.poolShort
      setPayError("")
      setReference(null)
      setDraft({ kind: "offer", place: mode, code: offer.code, label: `${place} · ${offer.name} · ${formatXof(offer.price)} ${currency}` })
      setOpen(true)
      return
    }
    if (!now || !day || hour === null || !chosen) return
    if (atMinutes(day, hour).getTime() <= now.getTime() || overlaps(chosen.path, atMinutes(day, hour), atMinutes(day, hour + 90))) {
      setError(labels.past)
      return
    }
    setPayError("")
    setReference(null)
    setDraft({ kind: "pitch", slug: chosen.slug, path: chosen.path, name: chosen.name, day, minutes: hour })
    setOpen(true)
  }

  async function confirm(formData: FormData) {
    if (!draft || pending) return
    setPending(true)
    setPayError("")
    const name = String(formData.get("name") ?? "")
    const phone = String(formData.get("phone") ?? "")
    if (draft.kind === "offer") {
      const result = await confirmOffer({ place: draft.place, code: draft.code, name, phone })
      setPending(false)
      if (!result.ok) {
        setPayError(result.error === "closed" ? labels.unavailable : labels.badContact)
        return
      }
      setReference(result.reference)
      setOfferCode(null)
      router.refresh()
      return
    }
    const result = await confirmPitch({
      slug: draft.slug,
      date: isoDay(draft.day),
      time: clockFromMinutes(draft.minutes),
      name,
      phone,
    })
    setPending(false)
    if (!result.ok) {
      setPayError(result.error === "taken" ? labels.taken : result.error === "past" ? labels.past : result.error === "closed" ? labels.closed : labels.badContact)
      return
    }
    const start = atMinutes(draft.day, draft.minutes)
    const end = atMinutes(draft.day, draft.minutes + 90)
    setExtra((current) => [...current, { path: draft.path, start: start.toISOString(), end: end.toISOString() }])
    setReference(result.reference)
    setHour(null)
    router.refresh()
  }

  const reservedCount = day && chosen ? hours.filter((item) => overlaps(chosen.path, atMinutes(day, item), atMinutes(day, item + 90))).length : 0
  const freeCount = hours.length - reservedCount

  return (
    <>
    <form
      id="reserver"
      className="scroll-mt-28"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="rounded-2xl border border-[#1e2a4a]/10 bg-[#f6f1e7] px-4 py-4 shadow-[0_20px_40px_-24px_rgba(20,17,14,0.45)] md:px-5 md:py-5">
        <div className="mb-4 flex flex-col items-center text-center md:mb-5">
          <span className="block h-1 w-14 bg-[#c9a44a]" />
          <h2 className="mt-3 font-display text-2xl tracking-tight text-[#1e2a4a] md:text-3xl">{labels.section}</h2>
        </div>
        <style href="journey-globe">{JOURNEY_GLOBE}</style>
        <div className="journey-globe grid grid-cols-3 gap-2 md:gap-3" role="radiogroup" aria-label={labels.journey}>
          {(
            [
              ["pitch", labels.pitches, labels.journeyPitch, "football"],
              ["gym", labels.gymShort, labels.journeyGym, "gym"],
              ["pool", labels.poolShort, labels.journeyPool, "pool"],
            ] as const
          ).map(([value, label, cue, icon]) => {
            const selected = mode === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setMode(value)
                  setOfferCode(null)
                  setError("")
                }}
                className={`flex h-full min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-4 text-center md:min-h-40 md:gap-3 md:py-5 ${
                  selected
                    ? "border-[#1e2a4a] bg-[#1e2a4a] text-[#f6edd0] shadow-[0_16px_30px_-20px_rgba(30,42,74,0.8)]"
                    : "border-[#1e2a4a]/10 bg-white text-[#1e2a4a] hover:border-[#c9a44a]"
                }`}
              >
                <Icon name={icon} compact disc={selected ? "bg-[#e4c56e] text-[#1e2a4a]" : "bg-[#f3ead2] text-[#1e2a4a]"} />
                <span className="font-display text-lg leading-tight tracking-tight md:text-2xl">{label}</span>
                <span className={`text-[11px] leading-4 tracking-wide md:text-xs ${selected ? "text-[#e4c56e]" : "text-[#5c6478]"}`}>{cue}</span>
              </button>
            )
          })}
        </div>

        {mode === "pitch" ? (
        <div className="mt-5">
        <Field label={labels.pitch}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={labels.pitch}>
            {pitches.map((item, index) => (
              <button
                key={item.path}
                type="button"
                role="radio"
                aria-checked={index === pitch}
                onClick={() => {
                  setPitch(index)
                  setError("")
                  if (hour !== null && day && overlaps(item.path, atMinutes(day, hour), atMinutes(day, hour + 90))) setHour(null)
                }}
                className={chip(index === pitch)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </Field>
        </div>
        ) : (
          <OfferChoices
            offers={mode === "gym" ? offers.gym : offers.pool}
            groups={mode === "gym"}
            selected={offerCode}
            currency={currency}
            labels={labels}
            onSelect={(code) => {
              setOfferCode(code)
              setError("")
            }}
          />
        )}

        {mode === "pitch" && now && cursor && horizon ? (
          <div className="mt-5 grid items-start gap-4 border-t border-[#1e2a4a]/10 pt-5 md:grid-cols-[17.5rem_minmax(0,1fr)]">
            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-display text-xl tracking-tight text-[#1e2a4a] capitalize">{monthTitle(cursor.year, cursor.month, intl)}</p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={labels.previousMonth}
                    disabled={cursor.year === now.getFullYear() && cursor.month === now.getMonth()}
                    onClick={() => setCursor(shiftMonth(cursor, -1))}
                    className={monthButton}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label={labels.nextMonth}
                    disabled={monthStart(shiftMonth(cursor, 1)).getTime() > horizon.getTime()}
                    onClick={() => setCursor(shiftMonth(cursor, 1))}
                    className={monthButton}
                  >
                    ›
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 text-center">
                {(locale === "en" ? ["M", "T", "W", "T", "F", "S", "S"] : ["L", "M", "M", "J", "V", "S", "D"]).map((name, index) => (
                  <span key={index} className="pb-2 text-[10px] tracking-[0.14em] text-[#1e2a4a]/40">
                    {name}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-1 text-center">
                {cells.map((item, index) => {
                  if (!item) return <span key={`empty-${index}`} />
                  const iso = isoDay(item)
                  const past = startOfDay(item).getTime() < startOfDay(now).getTime()
                  const beyond = startOfDay(item).getTime() > horizon.getTime()
                  const selected = iso === dayIso
                  const today = iso === isoDay(now)
                  const disabled = past || beyond
                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={disabled}
                      aria-pressed={selected}
                      aria-label={fullDate(item, intl)}
                      onClick={() => chooseDay(item)}
                      className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm transition ${
                        selected
                          ? "cursor-pointer bg-[#1e2a4a] text-[#f6edd0]"
                          : disabled
                            ? "cursor-not-allowed text-[#1e2a4a]/25"
                            : "cursor-pointer text-[#1e2a4a] hover:bg-white"
                      } ${today && !selected ? "shadow-[inset_0_0_0_1.5px_#c9a44a]" : ""}`}
                    >
                      {item.getDate()}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="min-h-64 rounded-2xl bg-white px-4 py-4 shadow-[inset_0_0_0_1px_rgba(30,42,74,0.08)] md:px-5">
              {day ? (
                <>
                  <p className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/45 uppercase">{labels.slotLength}</p>
                  <p className="font-display mt-1 text-[1.65rem] leading-tight tracking-tight text-[#1e2a4a] capitalize">{fullDate(day, intl)}</p>
                  {hours.length === 0 ? (
                    <p className="mt-3 text-sm leading-6 text-[#1e2a4a]/60">{labels.noSlots}</p>
                  ) : (
                    <>
                      <p className="mt-2 text-sm text-[#1e2a4a]/60">
                        {freeCount} {freeCount > 1 ? labels.manyFree : labels.oneFree}
                        {reservedCount > 0 ? ` · ${reservedCount} ${reservedCount > 1 ? labels.manyReserved : labels.oneReserved}` : ""}
                      </p>
                      <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label={labels.time}>
                        {hours.map((item) => {
                          const reserved = chosen ? overlaps(chosen.path, atMinutes(day, item), atMinutes(day, item + 90)) : false
                          const selected = hour === item
                          return (
                            <button
                              key={item}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              disabled={reserved}
                              onClick={() => {
                                setHour(item)
                                setError("")
                              }}
                              className={`flex flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left ${
                                reserved
                                  ? "cursor-not-allowed border-transparent bg-[#e8eef7] text-[#1e2a4a]/40"
                                  : selected
                                    ? "cursor-pointer border-[#1e2a4a] bg-[#1e2a4a] text-[#f6edd0]"
                                    : "cursor-pointer border-[#1e2a4a]/10 bg-[#f6f1e7]/60 text-[#1e2a4a] hover:border-[#c9a44a]"
                              }`}
                            >
                              <span className="text-[13px] leading-none tabular-nums">
                                {clockFromMinutes(item)} – {clockFromMinutes(item + 90)}
                              </span>
                              <span className="text-[10px] tracking-[0.14em] uppercase">{reserved ? labels.reserved : labels.free}</span>
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="flex h-full min-h-56 items-center justify-center px-4 text-center">
                  <p className="font-display max-w-[14rem] text-2xl leading-tight tracking-tight text-[#1e2a4a]">{labels.pickDay}</p>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {mode === "pitch" && hour !== null && chosen && day ? (
          <div className="mt-4 border-t border-[#1e2a4a]/10 pt-4 text-center">
            <button type="submit" className="inline-flex h-9 items-center justify-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] transition hover:bg-[#243456]">
              {labels.reserve}
            </button>
            <div className="mx-auto mt-3 max-w-md text-[13px] leading-5 text-[#1e2a4a]/60">
              {chosen.price !== null ? (
                <p className="font-display text-xl tracking-tight text-[#1e2a4a] tabular-nums">
                  {formatXof(chosen.price)} {currency}
                </p>
              ) : (
                <p>{labels.priceFollows}</p>
              )}
              <p>{labels.note}</p>
              <p>{labels.locksAfterPay}</p>
            </div>
          </div>
        ) : null}
        {error ? (
          <p className="mt-2 text-center text-sm text-ink" role="alert">
            {error}
          </p>
        ) : null}
        {mode !== "pitch" ? <p className="mt-4 text-[13px] leading-5 text-[#1e2a4a]/60">{labels.note}</p> : null}
        <div className="mt-4 flex items-center justify-between gap-4 border-t border-[#1e2a4a]/10 pt-4">
          <a href={locale === "en" ? "/en/recu" : "/recu"} className="text-sm text-[#1e2a4a]/70">
            {labels.findReceipt}
          </a>
          {mode !== "pitch" ? (
            <button
              type="submit"
              disabled={!offerCode}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] disabled:opacity-40"
            >
              {labels.subscribe}
            </button>
          ) : null}
        </div>
      </div>
    </form>
    {open && draft ? (
      <PayDialog
        labels={{
          ...labels,
          payTitle: draft.kind === "offer" ? labels.payOfferTitle : labels.payTitle,
          payText: draft.kind === "offer" ? labels.payOffer : labels.payText,
          confirmed: draft.kind === "offer" ? labels.confirmedOffer : labels.confirmed,
        }}
        summary={
          draft.kind === "pitch"
            ? `${draft.name} · ${fullDate(draft.day, intl)} · ${clockFromMinutes(draft.minutes)} – ${clockFromMinutes(draft.minutes + 90)}${priceSuffix(pitches, draft.slug, currency)}`
            : draft.label
        }
        pending={pending}
        error={payError}
        reference={reference}
        locale={locale}
        onClose={() => {
          if (pending) return
          setOpen(false)
        }}
        onConfirm={confirm}
      />
    ) : null}
    </>
  )
}

const monthButton =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#1e2a4a]/15 text-lg leading-none text-[#1e2a4a] transition hover:bg-[#1e2a4a] hover:text-[#f6edd0] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#1e2a4a]"

function PayDialog({
  labels,
  summary,
  pending,
  error,
  reference,
  locale,
  onClose,
  onConfirm,
}: {
  labels: {
    payTitle: string
    payText: string
    guestName: string
    guestPhone: string
    payConfirm: string
    close: string
    confirmed: string
    reference: string
    downloadReceipt: string
    referenceHint: string
    findReceipt: string
  }
  summary: string
  pending: boolean
  error: string
  reference: string | null
  locale: "fr" | "en"
  onClose: () => void
  onConfirm: (formData: FormData) => void
}) {
  const receiptHref = `${locale === "en" ? "/en/recu" : "/recu"}?ref=${reference ?? ""}`
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1c1915]/45 p-4 sm:items-center" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
        className="w-full max-w-md rounded-2xl bg-[#f6f1e7] px-5 py-5 text-[#1c1915] shadow-[0_24px_60px_-24px_rgba(20,17,14,0.6)]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {reference ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 id="pay-title" className="font-display text-3xl leading-none">
              {labels.confirmed}
            </h2>
            <p className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase">{labels.reference}</p>
            <p className="font-display text-3xl tracking-tight text-[#1e2a4a]">{reference}</p>
            <p className="max-w-xs text-sm leading-6 text-[#1e2a4a]/70">{labels.referenceHint}</p>
            <a
              href={`/api/recus/${reference}?lang=${locale}`}
              className="mt-1 inline-flex h-10 items-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]"
            >
              {labels.downloadReceipt}
            </a>
            <a href={receiptHref} className="text-sm text-[#1e2a4a]/70">
              {labels.findReceipt}
            </a>
            <button type="button" onClick={onClose} className="text-sm text-[#1e2a4a]/70">
              {labels.close}
            </button>
          </div>
        ) : (
          <form action={onConfirm} className="flex flex-col gap-4">
            <div>
              <h2 id="pay-title" className="font-display text-3xl leading-none">
                {labels.payTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#1e2a4a]/70">{labels.payText}</p>
              <p className="mt-3 text-sm text-[#1e2a4a]">{summary}</p>
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/70 uppercase">{labels.guestName}</span>
              <input name="name" required autoFocus autoComplete="name" className="h-11 rounded-xl border border-[#1e2a4a]/15 bg-white px-3 outline-none focus:border-[#1e2a4a]" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/70 uppercase">{labels.guestPhone}</span>
              <input name="phone" type="tel" required autoComplete="tel" className="h-11 rounded-xl border border-[#1e2a4a]/15 bg-white px-3 outline-none focus:border-[#1e2a4a]" />
            </label>
            {error ? <p className="text-sm">{error}</p> : null}
            <div className="flex items-center justify-center gap-4">
              <button type="submit" disabled={pending} className="inline-flex h-9 items-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] disabled:opacity-50">
                {labels.payConfirm}
              </button>
              <button type="button" onClick={onClose} className="text-sm text-[#1e2a4a]/70">
                {labels.close}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function OfferChoices({
  offers,
  groups,
  selected,
  currency,
  labels,
  onSelect,
}: {
  offers: Offer[]
  groups: boolean
  selected: string | null
  currency: string
  labels: { bySession: string; byPlan: string }
  onSelect: (code: string) => void
}) {
  const blocks = groups
    ? [
        { title: labels.bySession, items: offers.filter((item) => item.group === "session") },
        { title: labels.byPlan, items: offers.filter((item) => item.group === "plan") },
      ]
    : [{ title: "", items: offers }]
  if (!groups) {
    return (
      <div className="mt-5 border-t border-[#1e2a4a]/10 pt-5">
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {offers.map((item) => (
            <OfferCard key={item.code} item={item} active={item.code === selected} currency={currency} onSelect={onSelect} />
          ))}
        </div>
      </div>
    )
  }
  const sessions = blocks[0]?.items ?? []
  const plans = blocks[1]?.items ?? []
  return (
    <div className="mt-5 border-t border-[#1e2a4a]/10 pt-5">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <p className="col-span-2 text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase md:col-span-2">{labels.bySession}</p>
        <p className="col-span-2 text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase md:col-span-3">{labels.byPlan}</p>
        {sessions.map((item) => (
          <OfferCard key={item.code} item={item} active={item.code === selected} currency={currency} onSelect={onSelect} />
        ))}
        {plans.map((item) => (
          <OfferCard key={item.code} item={item} active={item.code === selected} currency={currency} onSelect={onSelect} />
        ))}
      </div>
    </div>
  )
}

function OfferCard({
  item,
  active,
  currency,
  onSelect,
}: {
  item: Offer
  active: boolean
  currency: string
  onSelect: (code: string) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(item.code)}
      className={`flex min-w-0 cursor-pointer flex-col items-start rounded-xl border px-3 py-3 text-left ${
        active ? "border-[#1e2a4a] bg-[#1e2a4a] text-[#f6edd0]" : "border-[#1e2a4a]/10 bg-white text-[#1e2a4a] hover:border-[#c9a44a]"
      }`}
    >
      <span className="text-sm leading-5">{item.name}</span>
      <span className="mt-2 font-display text-2xl leading-none tracking-tight tabular-nums">{formatXof(item.price)}</span>
      <span className="mt-1 text-[11px] tracking-[0.12em] uppercase opacity-70">{currency}</span>
      {item.detail ? <span className="mt-2 text-xs opacity-70">{item.detail}</span> : null}
    </button>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[11px] tracking-[0.16em] text-[#1e2a4a]/70 uppercase">{label}</legend>
      {children}
    </fieldset>
  )
}

const JOURNEY_GLOBE = `
.journey-globe button { transition: transform 200ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out; }
.journey-globe button:hover, .journey-globe button:focus-visible {
  position: relative;
  z-index: 2;
  transform: translateY(-6px);
  border-color: #c9a44a;
  box-shadow: 0 14px 28px -8px rgba(30, 42, 74, 0.35);
}
.journey-globe button span.rounded-full svg { animation: journey-bob 3.4s ease-in-out infinite; }
.journey-globe button:nth-child(2) span.rounded-full svg { animation-duration: 4.1s; }
.journey-globe button:nth-child(3) span.rounded-full svg { animation-duration: 2.8s; }
@keyframes journey-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
.journey-globe button:hover span.rounded-full, .journey-globe button:focus-visible span.rounded-full {
  background-color: #e4c56e;
  color: #1e2a4a;
}
@media (prefers-reduced-motion: reduce) {
  .journey-globe button { transition: none; }
  .journey-globe button span.rounded-full svg { animation: none; }
  .journey-globe button:hover, .journey-globe button:focus-visible { transform: none; }
}
`

function chip(selected: boolean) {
  return `cursor-pointer rounded-full border px-3 py-1.5 text-sm ${
    selected ? "border-[#1e2a4a] bg-[#1e2a4a] text-[#f6edd0]" : "border-[#d5deef] bg-white text-[#1e2a4a] hover:border-[#1e2a4a]"
  }`
}

function priceSuffix(pitches: { slug: string; price: number | null }[], slug: string, currency: string) {
  const price = pitches.find((item) => item.slug === slug)?.price
  return price == null ? "" : ` · ${formatXof(price)} ${currency}`
}

function clock(hour: number, minute: number) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

function clockFromMinutes(total: number) {
  return clock(Math.floor(total / 60) % 24, total % 60)
}

function atMinutes(day: Date, minutes: number) {
  const value = new Date(day)
  value.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
  return value
}

function startOfDay(day: Date) {
  const value = new Date(day)
  value.setHours(0, 0, 0, 0)
  return value
}

function addDays(day: Date, count: number) {
  const value = new Date(day)
  value.setDate(value.getDate() + count)
  return value
}

function isoDay(day: Date) {
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`
}

function parseIso(iso: string) {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, month - 1, day)
}

function monthStart(cursor: { year: number; month: number }) {
  return new Date(cursor.year, cursor.month, 1)
}

function shiftMonth(cursor: { year: number; month: number }, delta: number) {
  const next = new Date(cursor.year, cursor.month + delta, 1)
  return { year: next.getFullYear(), month: next.getMonth() }
}

function monthCells(year: number, month: number) {
  const first = new Date(year, month, 1)
  const pad = (first.getDay() + 6) % 7
  const count = new Date(year, month + 1, 0).getDate()
  const cells: (Date | null)[] = Array.from({ length: pad }, () => null)
  for (let day = 1; day <= count; day += 1) cells.push(new Date(year, month, day))
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function monthTitle(year: number, month: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(year, month, 1))
}

function fullDate(day: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(day)
}

