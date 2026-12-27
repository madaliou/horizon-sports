"use client"

import Link from "next/link"
import { useActionState, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { cancelClass, primaryClass, SiteDialog } from "@/components/site-dialog"
import { formatXof } from "@/lib/money"
import { Icon, markFor } from "./facility-icons"
import { PaySpinner } from "./pay-spinner"
import { PhoneField } from "./phone-field"
import { confirmPitch } from "@/modules/bookings/confirm"
import { confirmOffer } from "@/modules/bookings/confirm-offer"
import { BOOKING_HORIZON_DAYS, SLOT_MINUTES } from "@/modules/bookings/slots"

function GlobeScene({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={`${className}${inView ? " is-in" : ""}`}>
      {children}
    </div>
  )
}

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
    guestPhone: string
    guestCountry: string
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
    payPoolTitle: string
    payPool: string
    payGymTitle: string
    payGym: string
    payGymConfirm: string
    payPending: string
    confirmedOffer: string
    unavailable: string
    paymentClosed: string
    barTitle: string
    barCue: string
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
  const [opened, setOpened] = useState(anchor || initialMode !== "pitch")
  const [pitchChosen, setPitchChosen] = useState(anchor && initialMode === "pitch")
  const [motion, setMotion] = useState<"forward" | "back">("forward")
  const [seenRank, setSeenRank] = useState(0)
  const intl = locale === "en" ? "en-GB" : "fr-FR"
  const reloadHandled = useRef(false)
  const awaitingCleanUrl = useRef(false)

  useEffect(() => {
    const current = new Date()
    setNow(current)
    setCursor({ year: current.getFullYear(), month: current.getMonth() })
  }, [])

  useEffect(() => {
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) setPending(false)
    }
    window.addEventListener("pageshow", onShow)
    return () => window.removeEventListener("pageshow", onShow)
  }, [])

  useEffect(() => {
    const reset = () => {
      setMode("pitch")
      setOfferCode(null)
      setPitch(0)
      setDayIso(null)
      setHour(null)
      setError("")
      setOpened(false)
      setPitchChosen(false)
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
      setOpened(false)
      setPitchChosen(false)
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
    setOpened(anchor || initialMode !== "pitch")
    setPitchChosen(anchor && initialMode === "pitch")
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
    setDayIso(isoDay(next))
    setHour(null)
    setError("")
  }

  function jump(index: number) {
    setError("")
    if (index === 0) {
      setOpened(false)
      setPitchChosen(false)
      setOfferCode(null)
      setDayIso(null)
      setHour(null)
      return
    }
    if (mode !== "pitch") return
    if (index === 1) {
      setPitchChosen(false)
      setDayIso(null)
      setHour(null)
    } else if (index === 2) {
      setDayIso(null)
      setHour(null)
    } else if (index === 3) {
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
    const phone = String(formData.get("phone") ?? "")
    const country = String(formData.get("country") ?? "")
    if (draft.kind === "offer") {
      const result = await confirmOffer({ place: draft.place, code: draft.code, phone, country, locale })
      if (!result.ok) {
        setPending(false)
        setPayError(result.error === "closed" ? labels.unavailable : result.error === "payment" ? labels.paymentClosed : labels.badContact)
        return
      }
      if (result.payUrl) {
        window.location.assign(result.payUrl)
        return
      }
      setPending(false)
      setReference(result.reference)
      setOfferCode(null)
      router.refresh()
      return
    }
    const result = await confirmPitch({
      slug: draft.slug,
      date: isoDay(draft.day),
      time: clockFromMinutes(draft.minutes),
      phone,
      country,
      locale,
    })
    if (!result.ok) {
      setPending(false)
      setPayError(
        result.error === "taken"
          ? labels.taken
          : result.error === "past"
            ? labels.past
            : result.error === "closed"
              ? labels.closed
              : result.error === "payment"
                ? labels.paymentClosed
                : labels.badContact,
      )
      return
    }
    window.location.assign(result.payUrl)
  }

  const reservedCount = day && chosen ? hours.filter((item) => overlaps(chosen.path, atMinutes(day, item), atMinutes(day, item + 90))).length : 0
  const freeCount = hours.length - reservedCount
  const stage = !opened
    ? "gate"
    : mode === "pitch"
      ? !pitchChosen
        ? "pitches"
        : !dayIso
          ? "calendar"
          : hour === null
            ? "slots"
            : "commit"
      : mode === "gym"
        ? "offers-gym"
        : "offers-pool"
  const rank = stage === "gate" ? 0 : stage === "pitches" || stage.startsWith("offers") ? 1 : stage === "calendar" ? 2 : stage === "slots" ? 3 : 4
  if (rank !== seenRank) {
    setSeenRank(rank)
    setMotion(rank < seenRank ? "back" : "forward")
  }
  const glide = motion === "back" ? "screen-back" : "screen-forward"
  const steps =
    mode === "pitch"
      ? [labels.journey, labels.pitch, labels.date, labels.time, labels.reserve]
      : [labels.journey, mode === "gym" ? labels.journeyGym : labels.journeyPool]
  const journeys = [
    ["pitch", labels.pitches, labels.journeyPitch, "/images/slide/football.jpg", "center 42%"],
    ["gym", labels.gymShort, labels.journeyGym, "/images/slide/gym.jpg", "82% 36%"],
    ["pool", labels.poolShort, labels.journeyPool, "/images/slide/piscine.jpg", "58% 55%"],
  ] as const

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
      <div data-mode={opened ? mode : "gate"} className="book-stage relative overflow-hidden rounded-[2rem] border border-[#1e2a4a]/10 px-5 py-7 text-[#1e2a4a] shadow-[0_28px_56px_-36px_rgba(30,42,74,0.28)] md:px-10 md:py-9">
        <span className="book-stars" aria-hidden />
        <span key={stage} className="gold-draw relative z-10 block h-1 w-24 bg-[#c9a44a]" />
        <div className="relative z-10">
        <p className="mt-3 text-xs tracking-[0.22em] text-[#1e2a4a] uppercase">{labels.quick}</p>
        <h2 className="mt-1.5 max-w-3xl font-display text-3xl tracking-tight text-[#1e2a4a] md:text-4xl">{labels.section}</h2>
        <style href="journey-globe">{JOURNEY_GLOBE}</style>
        {rank > 0 ? <Rail steps={steps} current={rank} onJump={jump} label={labels.journey} /> : null}
        <div className="stage-viewport relative mt-2">
        {stage === "gate" ? (
        <GlobeScene key="gate" className={`${glide} gate globe-scene`}>
          <span className="orbit-belt" aria-hidden />
          <div className="planet-wrap" aria-hidden>
            <span className="orbit-ring orbit-ring-a" />
            <span className="orbit-ring orbit-ring-b" />
            <span className="orbit-sat orbit-sat-a"><span /></span>
            <span className="orbit-sat orbit-sat-b"><span /></span>
            <span className="planet">
              <span className="planet-surface" />
              <span className="planet-shine" />
              <span className="equator" />
              <span className="meridian" />
              <span className="meridian-tilt">
                <span className="meridian meridian-slow" />
              </span>
            </span>
          </div>
          <div className="globe-orbit">
          <div className="contents" role="radiogroup" aria-label={labels.journey}>
          {journeys.map(([value, label, cue, photo, focus], index) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={false}
                onClick={() => {
                  setMode(value)
                  setOpened(true)
                  setPitchChosen(false)
                  setOfferCode(null)
                  setDayIso(null)
                  setHour(null)
                  setError("")
                }}
                className={`globe-btn globe-pos-${index + 1}`}
              >
                <span className="globe-drop">
                  <span className="globe-hold">
                    <span className="globe-spin" aria-hidden />
                    <img src={photo} alt="" className="globe-photo" style={{ objectPosition: focus }} />
                  </span>
                  <span className="globe-copy">
                    <span className="globe-name">{label}</span>
                    <span className="globe-cue">{cue}</span>
                  </span>
                </span>
              </button>
          ))}
          </div>
          <Link href={locale === "en" ? "/en/menu" : "/menu"} className="globe-btn globe-pos-4">
            <span className="globe-drop">
              <span className="globe-hold">
                <span className="globe-spin" aria-hidden />
                <img src="/images/slide/bar-restaurant-5.jpg" alt="" className="globe-photo" style={{ objectPosition: "18% 48%" }} />
              </span>
              <span className="globe-copy">
                <span className="globe-name">{labels.barTitle}</span>
                <span className="globe-cue">{labels.barCue}</span>
              </span>
            </span>
          </Link>
          </div>
        </GlobeScene>
        ) : null}

        {stage === "pitches" ? (
          <div key="pitches" className={`${glide} flex min-h-[30rem] flex-col justify-center`}>
            <p className="text-xs tracking-[0.18em] text-[#1e2a4a] uppercase">{labels.pitch}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={labels.pitch}>
              {pitches.map((item, index) => (
                <button
                  key={item.path}
                  type="button"
                  role="radio"
                  aria-checked={false}
                  onClick={() => {
                    setPitch(index)
                    setPitchChosen(true)
                    setDayIso(null)
                    setHour(null)
                    setError("")
                  }}
                  className="pitch-card slot-pop"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <span className="globe-hold globe-hold-sm">
                    <span className="globe-spin" aria-hidden />
                    <span className="relative z-10">
                      <Icon name={markFor(item.path)} compact disc="bg-[#c9a44a] text-[#1e2a4a]" />
                    </span>
                  </span>
                  <span className="min-w-0 text-left">
                    <span className="block font-display text-2xl leading-tight tracking-tight">{item.name}</span>
                    <span className="mt-1 block text-sm text-[#1e2a4a] tabular-nums">
                      {item.price !== null ? `${formatXof(item.price)} ${currency}` : labels.priceFollows}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {stage.startsWith("offers") ? (
          <div key={stage} className={`${glide} flex min-h-[30rem] flex-col justify-center`}>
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
            {offerCode ? (
              <div className="commit-dock mt-8 text-center">
                <button type="submit" className="sheen-btn inline-flex h-14 w-full max-w-xs items-center justify-center rounded-full bg-[#c9a44a] px-6 font-display text-xl text-[#1e2a4a]">
                  {labels.subscribe}
                </button>
                <p className="mx-auto mt-3 max-w-md text-sm leading-5 text-[#1e2a4a]">{labels.note}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {stage === "calendar" && now && cursor && horizon ? (
          <div key="calendar" className={`${glide} mx-auto flex min-h-[30rem] w-full max-w-md flex-col justify-center`}>
            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-display text-3xl tracking-tight text-[#1e2a4a] capitalize">{monthTitle(cursor.year, cursor.month, intl)}</p>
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
                  <span key={index} className="pb-2 text-xs tracking-[0.14em] text-[#1e2a4a]">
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
                      className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full text-base transition ${
                        selected
                          ? "cursor-pointer bg-[#c9a44a] text-[#1e2a4a]"
                          : disabled
                            ? "cursor-not-allowed text-[#1e2a4a]/45"
                            : "cursor-pointer text-[#1e2a4a] hover:bg-[#c9a44a]/25"
                      } ${today && !selected ? "shadow-[inset_0_0_0_1.5px_rgba(201,164,74,0.7)]" : ""}`}
                    >
                      {item.getDate()}
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="mt-6 text-center font-display text-2xl leading-tight tracking-tight text-[#1e2a4a]">{labels.pickDay}</p>
          </div>
        ) : null}

        {stage === "slots" && day ? (
          <div key={dayIso ?? "slots"} className={`${glide} flex min-h-[30rem] flex-col justify-center`}>
            <p className="text-xs tracking-[0.16em] text-[#1e2a4a] uppercase">{labels.slotLength}</p>
            <p className="font-display mt-1 text-4xl leading-tight tracking-tight text-[#1e2a4a] capitalize md:text-5xl">{fullDate(day, intl)}</p>
            {chosen ? <p className="mt-2 text-base text-[#1e2a4a]">{chosen.name}</p> : null}
            {hours.length === 0 ? (
              <p className="mt-6 text-base leading-6 text-[#1e2a4a]">{labels.noSlots}</p>
            ) : (
              <>
                <p className="mt-3 text-base text-[#1e2a4a]">
                  {freeCount} {freeCount > 1 ? labels.manyFree : labels.oneFree}
                  {reservedCount > 0 ? (
                    <span className="font-medium text-[#5a1e1c]">
                      {` · ${reservedCount} ${reservedCount > 1 ? labels.manyReserved : labels.oneReserved}`}
                    </span>
                  ) : null}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label={labels.time}>
                  {hours.map((item, index) => {
                    const reserved = chosen ? overlaps(chosen.path, atMinutes(day, item), atMinutes(day, item + 90)) : false
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={false}
                        disabled={reserved}
                        onClick={() => {
                          setHour(item)
                          setError("")
                        }}
                        className={`slot-tile slot-pop ${reserved ? "is-taken" : ""}`}
                        style={{ animationDelay: `${index * 45}ms` }}
                      >
                        <span className="text-sm leading-none tabular-nums">
                          {clockFromMinutes(item)} – {clockFromMinutes(item + 90)}
                        </span>
                        <span className={`text-xs tracking-[0.14em] uppercase ${reserved ? "font-semibold text-[#4a1816]" : "text-[#1e2a4a]"}`}>
                          {reserved ? labels.reserved : labels.free}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        ) : null}

        {stage === "commit" && chosen && day && hour !== null ? (
          <div key="commit" className={`${glide} relative flex min-h-[30rem] flex-col items-center justify-center overflow-hidden text-center`}>
            <span className="orbit-ring orbit-ring-b" aria-hidden />
            <p className="relative text-xs tracking-[0.18em] text-[#1e2a4a] uppercase">{labels.slotLength}</p>
            <h3 className="relative mt-3 max-w-3xl font-display text-4xl tracking-tight text-[#1e2a4a] md:text-6xl">{chosen.name}</h3>
            <p className="relative mt-4 text-xl text-[#1e2a4a] capitalize">{fullDate(day, intl)}</p>
            <p className="relative mt-1 font-display text-3xl text-[#1e2a4a] tabular-nums">
              {clockFromMinutes(hour)} – {clockFromMinutes(hour + 90)}
            </p>
            {chosen.price !== null ? (
              <p className="relative mt-6 font-display text-5xl tracking-tight text-[#1e2a4a] tabular-nums">
                {formatXof(chosen.price)} <span className="text-2xl text-[#1e2a4a]">{currency}</span>
              </p>
            ) : (
              <p className="relative mt-6 text-base text-[#1e2a4a]">{labels.priceFollows}</p>
            )}
            <button type="submit" className="sheen-btn relative mt-8 inline-flex h-14 w-full max-w-xs items-center justify-center rounded-full bg-[#c9a44a] px-6 font-display text-xl text-[#1e2a4a]">
              {labels.reserve}
            </button>
            <p className="relative mt-4 max-w-md text-sm leading-5 text-[#1e2a4a]">{labels.note}</p>
            <p className="relative text-sm leading-5 text-[#1e2a4a]">{labels.locksAfterPay}</p>
          </div>
        ) : null}
        </div>
        {error ? (
          <p className="mt-4 text-center text-sm text-[#7a2e28]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-6 border-t border-[#1e2a4a]/10 pt-4">
          <a href={locale === "en" ? "/en/recu" : "/recu"} className="text-sm text-[#1e2a4a]">
            {labels.findReceipt}
          </a>
        </div>
        </div>
      </div>
    </form>
    {open && draft ? (
      <PayDialog
        labels={{
          ...labels,
          payTitle: draft.kind === "offer" ? (draft.place === "gym" ? labels.payGymTitle : labels.payPoolTitle) : labels.payTitle,
          payText: draft.kind === "offer" ? (draft.place === "gym" ? labels.payGym : labels.payPool) : labels.payText,
          payConfirm: draft.kind === "pitch" || draft.kind === "offer" ? labels.payGymConfirm : labels.payConfirm,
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
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#1e2a4a]/20 text-lg leading-none text-[#1e2a4a] transition hover:bg-[#c9a44a]/25 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"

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
    guestPhone: string
    guestCountry: string
    payConfirm: string
    payPending: string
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
  onConfirm: (formData: FormData) => void | Promise<void>
}) {
  const [, submit, submitting] = useActionState(async (_previous: null, formData: FormData) => {
    await onConfirm(formData)
    return null
  }, null)
  const busy = pending || submitting
  const receiptHref = `${locale === "en" ? "/en/recu" : "/recu"}?ref=${reference ?? ""}`
  if (reference) {
    return (
      <SiteDialog title={labels.confirmed} onClose={onClose}>
        <p className="mt-5 text-sm tracking-[0.16em] text-[#1e2a4a] uppercase">{labels.reference}</p>
        <p className="mt-2 font-display text-4xl tracking-tight text-[#1e2a4a]">{reference}</p>
        <p className="mt-3 text-base leading-7 text-[#2c3344]">{labels.referenceHint}</p>
        <a href={`/api/recus/${reference}?lang=${locale}`} className={`${primaryClass} mt-6`}>
          {labels.downloadReceipt}
        </a>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a href={receiptHref} className="text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
            {labels.findReceipt}
          </a>
          <button type="button" onClick={onClose} className={cancelClass}>
            {labels.close}
          </button>
        </div>
      </SiteDialog>
    )
  }
  return (
    <SiteDialog title={labels.payTitle} text={labels.payText} onClose={onClose} locked={busy}>
      <p className="mt-4 rounded-2xl bg-[#fbf6e4] px-4 py-3 text-base leading-6 text-[#1e2a4a]">{summary}</p>
      <form action={submit} className="mt-5 flex flex-col gap-5">
        <PhoneField label={labels.guestPhone} countryLabel={labels.guestCountry} locale={locale} />
        {error ? (
          <p role="alert" className="text-base text-[#9b2c2c]">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryClass} disabled:cursor-wait disabled:opacity-100`}>
          {busy ? <PaySpinner /> : null}
          {busy ? labels.payPending : labels.payConfirm}
        </button>
        <button type="button" onClick={onClose} disabled={busy} className={`${cancelClass} self-start`}>
          {labels.close}
        </button>
      </form>
    </SiteDialog>
  )
}

function Rail({ steps, current, onJump, label }: { steps: string[]; current: number; onJump: (index: number) => void; label: string }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-1 gap-y-2" aria-label={label}>
      {steps.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <div key={step} className="flex items-center gap-1">
            <button
              type="button"
              disabled={!done}
              aria-current={active ? "step" : undefined}
              onClick={() => onJump(index)}
              className={`flex items-center gap-2 rounded-full px-1.5 py-1 ${done ? "cursor-pointer" : "cursor-default"}`}
            >
              <span
                className={`grid size-7 place-items-center rounded-full font-display text-xs ${
                  active ? "bg-[#c9a44a] text-[#1e2a4a]" : done ? "bg-[#3b6ba8] text-[#fffdf8]" : "bg-[#1e2a4a]/15 text-[#1e2a4a]"
                }`}
              >
                {index + 1}
              </span>
              <span className="text-sm tracking-[0.08em] text-[#1e2a4a] uppercase">{step}</span>
            </button>
            {index < steps.length - 1 ? <span className={`rail-line ${done ? "is-done" : ""}`} aria-hidden /> : null}
          </div>
        )
      })}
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
  if (!groups) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {offers.map((item, index) => (
          <OfferCard key={item.code} item={item} active={item.code === selected} currency={currency} onSelect={onSelect} delay={index * 70} />
        ))}
      </div>
    )
  }
  const sessions = offers.filter((item) => item.group === "session")
  const plans = offers.filter((item) => item.group === "plan")
  return (
    <div className="grid gap-8">
      <section>
        <p className="mb-3 text-xs tracking-[0.16em] text-[#1e2a4a] uppercase">{labels.bySession}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {sessions.map((item, index) => (
            <OfferCard key={item.code} item={item} active={item.code === selected} currency={currency} onSelect={onSelect} delay={index * 70} />
          ))}
        </div>
      </section>
      <section>
        <p className="mb-3 text-xs tracking-[0.16em] text-[#1e2a4a] uppercase">{labels.byPlan}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {plans.map((item, index) => (
            <OfferCard key={item.code} item={item} active={item.code === selected} currency={currency} onSelect={onSelect} delay={180 + index * 70} />
          ))}
        </div>
      </section>
    </div>
  )
}

function OfferCard({
  item,
  active,
  currency,
  delay,
  onSelect,
}: {
  item: Offer
  active: boolean
  currency: string
  delay: number
  onSelect: (code: string) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(item.code)}
      className={`offer-card slot-pop flex min-w-0 cursor-pointer flex-col items-start rounded-2xl border px-4 py-5 text-left ${
        active ? "border-[#c9a44a] bg-[#c9a44a] text-[#1e2a4a]" : "border-[#c9a44a]/30 bg-[#fffdf8] text-[#1e2a4a]"
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="text-base leading-5 text-[#1e2a4a]">{item.name}</span>
      <span className="mt-3 font-display text-3xl leading-none tracking-tight text-[#1e2a4a] tabular-nums">{formatXof(item.price)}</span>
      <span className="mt-2 text-xs tracking-[0.12em] text-[#1e2a4a] uppercase">{currency}</span>
      {item.detail ? <span className="mt-2 text-sm text-[#1e2a4a]">{item.detail}</span> : null}
    </button>
  )
}

const JOURNEY_GLOBE = `
@keyframes gold-draw { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes slot-pop { from { opacity: 0; transform: translateY(16px) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes floaty {
  0%, 100% { transform: translateY(0) scale(1); }
  28% { transform: translateY(-11px) scale(1.03); }
  42% { transform: translateY(0) scale(0.97); }
  58% { transform: translateY(-6px) scale(1.015); }
  72% { transform: translateY(0) scale(1); }
}
@keyframes drift { 50% { transform: translate(-36px, 28px) scale(1.08); } }
@keyframes planet-breathe {
  0%, 100% { box-shadow: inset -22px -16px 32px rgba(30,42,74,0.42), 0 0 0 1px rgba(201,164,74,0.45), 0 20px 40px -18px rgba(30,42,74,0.22); }
  50% { box-shadow: inset -22px -16px 32px rgba(30,42,74,0.42), 0 0 0 1px rgba(201,164,74,0.85), 0 0 32px 6px rgba(201,164,74,0.35), 0 20px 40px -18px rgba(30,42,74,0.22); }
}
@keyframes planet-bounce {
  0%, 100% { transform: scale(1); }
  35% { transform: scale(1.07); }
  52% { transform: scale(0.95); }
  68% { transform: scale(1.03); }
}
@keyframes planet-tilt {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(6deg); }
}
@keyframes shine-sweep {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@keyframes belt-pulse {
  0%, 100% { opacity: 0.4; transform: rotate(-10deg) scale(1); }
  50% { opacity: 0.9; transform: rotate(10deg) scale(1.04); }
}
@keyframes star-drift {
  from { background-position: 0 0, 24px 36px; }
  to { background-position: 48px 48px, 96px 108px; }
}
@keyframes globe-fall {
  0% { opacity: 0; transform: translateY(-3.75rem) scale(0.94); }
  58% { opacity: 1; transform: translateY(0.55rem) scale(1.04); }
  74% { transform: translateY(-0.32rem) scale(0.98); }
  88% { transform: translateY(0.14rem) scale(1.01); }
  100% { opacity: 1; transform: none; }
}
@keyframes photo-drift {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.07); }
}
@keyframes screen-forward { from { opacity: 0; transform: translate3d(72px, 18px, 0) rotateY(-12deg) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes screen-back { from { opacity: 0; transform: translate3d(-72px, 14px, 0) rotateY(12deg) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes dock-in { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
@keyframes sheen { from { transform: translateX(-120%); } to { transform: translateX(120%); } }
@keyframes dialog-in { from { opacity: 0; transform: translateY(28px) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes veil-in { from { opacity: 0; } to { opacity: 1; } }
.book-stage {
  background: #fffdf8;
}
.book-stage[data-mode="pitch"] {
  background: #f7faf4;
}
.book-stage[data-mode="gym"] {
  background: #fbf7ee;
}
.book-stage[data-mode="pool"] {
  background: #f4f8fb;
}
.book-stars {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  background-image: radial-gradient(#c9a44a 1.1px, transparent 1.2px), radial-gradient(#1e2a4a 0.9px, transparent 1.1px);
  background-size: 52px 52px, 78px 78px;
  background-position: 0 0, 24px 36px;
  animation: star-drift 36s linear infinite;
}
.book-stage[data-mode="gate"] .book-stars { opacity: 0.2; }
.gold-draw { transform-origin: left center; animation: gold-draw 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
.stage-viewport { perspective: 1400px; }
.screen-forward { animation: screen-forward 0.72s cubic-bezier(0.16, 1, 0.3, 1) both; transform-origin: center center; }
.screen-back { animation: screen-back 0.72s cubic-bezier(0.16, 1, 0.3, 1) both; transform-origin: center center; }
.globe-scene { position: relative; display: flex; width: 100%; min-height: 0; margin-inline: 0; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; padding-top: 0.75rem; }
.planet-wrap { position: relative; z-index: 1; width: 8rem; height: 8rem; flex: none; animation: planet-tilt 9s ease-in-out infinite; }
.planet { position: absolute; inset: 12%; border-radius: 999px; background: radial-gradient(circle at 32% 26%, #fff8ea 0%, #e4d4a8 26%, #c9a44a 58%, #1e2a4a 86%); box-shadow: inset -22px -16px 32px rgba(30,42,74,0.42), 0 0 0 1px rgba(201,164,74,0.45), 0 20px 40px -18px rgba(30,42,74,0.22); overflow: hidden; animation: planet-breathe 4.8s ease-in-out infinite, planet-bounce 2.4s ease-in-out infinite; }
.planet-surface { position: absolute; inset: -30%; background: repeating-conic-gradient(from 18deg, rgba(30,42,74,0.16) 0 10deg, transparent 10deg 26deg); animation: spin 22s linear infinite; }
.planet-shine { position: absolute; inset: -40%; background: conic-gradient(from 40deg, transparent 0 62%, rgba(255,253,248,0.45) 70%, transparent 82%); animation: shine-sweep 10s linear infinite; }
.planet-wrap::after { content: ""; position: absolute; inset: -2%; border-radius: 999px; pointer-events: none; }
.equator { position: absolute; left: -8%; right: -8%; top: 46%; height: 18%; border-radius: 50%; border: 1px solid rgba(201,164,74,0.45); }
.meridian { position: absolute; inset: 8%; border-radius: 999px; border: 1px solid rgba(201,164,74,0.4); border-top-color: transparent; border-bottom-color: transparent; animation: spin 8s linear infinite; }
.meridian-tilt { position: absolute; inset: 0; transform: rotate(62deg); }
.meridian-slow { animation-duration: 12s; animation-direction: reverse; border-color: rgba(201,164,74,0.55); border-top-color: transparent; border-bottom-color: transparent; }
.orbit-ring { position: absolute; left: 50%; top: 50%; border-radius: 999px; pointer-events: none; }
.orbit-ring-a { width: min(22rem, 70%); aspect-ratio: 1; translate: -50% -50%; background: conic-gradient(from 20deg, transparent 0 55%, rgba(201,164,74,0.85) 74%, transparent 88%); -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px)); mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px)); animation: spin 14s linear infinite; }
.orbit-ring-b { width: min(28rem, 86%); aspect-ratio: 1; translate: -50% -50%; border: 1px dashed rgba(201,164,74,0.55); animation: spin 22s linear infinite reverse; }
.planet-wrap .orbit-ring-a { width: 175%; }
.planet-wrap .orbit-ring-b { width: 235%; }
.orbit-sat { position: absolute; inset: -22%; border-radius: 999px; pointer-events: none; animation: spin 11s linear infinite; }
.orbit-sat-b { inset: -34%; animation-duration: 17s; animation-direction: reverse; }
.orbit-sat span { position: absolute; top: 0; left: 50%; width: 0.55rem; height: 0.55rem; translate: -50% 0; border-radius: 999px; background: #c9a44a; box-shadow: 0 0 12px 2px rgba(201,164,74,0.8); }
.orbit-sat-b span { width: 0.4rem; height: 0.4rem; background: #fffdf8; box-shadow: 0 0 10px 2px rgba(255,253,248,0.7); }
.orbit-belt { position: absolute; z-index: 0; left: 50%; top: 50%; width: 88%; height: 38%; translate: -50% -50%; border-radius: 50%; pointer-events: none; border: 1px solid rgba(201,164,74,0.45); animation: belt-pulse 7s ease-in-out infinite; }
.globe-orbit { display: grid; width: 100%; grid-template-columns: 1fr 1fr; gap: 0.6rem; z-index: 2; }
.globe-drop { display: flex; width: 100%; min-width: 0; flex-direction: column; align-items: center; justify-content: center; opacity: 0; }
.globe-scene.is-in .globe-drop { animation: globe-fall 0.95s ease both; }
.globe-scene.is-in .globe-pos-1 .globe-drop { animation-delay: 0.05s; }
.globe-scene.is-in .globe-pos-2 .globe-drop { animation-delay: 0.38s; }
.globe-scene.is-in .globe-pos-3 .globe-drop { animation-delay: 0.71s; }
.globe-scene.is-in .globe-pos-4 .globe-drop { animation-delay: 1.04s; }
@media (max-width: 479px) {
  .planet-wrap { width: 6.5rem; height: 6.5rem; }
  .planet-wrap .orbit-ring-a { width: 148%; }
  .planet-wrap .orbit-ring-b { width: 188%; }
  .globe-name { font-size: 0.84rem; }
  .globe-cue { font-size: 0.66rem; }
}
@media (min-width: 768px) {
  .globe-orbit { gap: 1rem; }
  .planet-wrap { width: 9.5rem; height: 9.5rem; }
}
@media (min-width: 1024px) {
  .globe-scene { width: calc(100% + 4rem); min-height: 42rem; margin-inline: -2rem; padding-top: 0; }
  .planet-wrap { position: absolute; left: 50%; top: 50%; width: 12.5rem; height: 12.5rem; translate: -50% -50%; }
  .planet-wrap .orbit-ring-a { width: 148%; }
  .planet-wrap .orbit-ring-b { width: 178%; }
  .globe-orbit { position: absolute; inset: 0; display: block; }
  .globe-pos-1 { position: absolute; top: 0; left: 50%; translate: -50% 0; transform-origin: center top; }
  .globe-pos-2 { position: absolute; top: 48%; left: 1.35rem; translate: 0 -50%; transform-origin: left center; }
  .globe-pos-3 { position: absolute; top: 48%; right: 1.35rem; translate: 0 -50%; transform-origin: right center; }
  .globe-pos-4 { position: absolute; bottom: 0; left: 50%; translate: -50% 0; transform-origin: center bottom; }
}
@media (min-width: 1280px) {
  .globe-scene { min-height: 44rem; }
  .planet-wrap { width: 13.25rem; height: 13.25rem; }
  .globe-pos-2 { left: 1.75rem; }
  .globe-pos-3 { right: 1.75rem; }
}
.globe-btn { z-index: 1; display: flex; min-width: 0; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; background: transparent; border: 0; color: inherit; padding: 0.25rem; text-decoration: none; transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1); }
@media (max-width: 767px) {
  .globe-btn { position: relative; }
}
@media (hover: hover) and (min-width: 1024px) {
  .globe-orbit:hover .globe-btn, .globe-orbit:focus-within .globe-btn { transform: scale(0.92); }
  .globe-orbit:hover .globe-btn:hover, .globe-orbit:focus-within .globe-btn:focus-visible { z-index: 8; transform: scale(1.12); }
}
.globe-hold { position: relative; display: grid; place-items: center; width: clamp(5.75rem, 30vw, 8rem); height: clamp(5.75rem, 30vw, 8rem); animation: floaty 5.6s ease-in-out infinite; }
@media (min-width: 1024px) {
  .globe-hold { width: clamp(10.25rem, 14vw, 12.75rem); height: clamp(10.25rem, 14vw, 12.75rem); }
}
.globe-btn:nth-child(2) .globe-hold { animation-duration: 6.6s; animation-delay: -2.1s; }
.globe-btn:nth-child(3) .globe-hold { animation-duration: 4.8s; animation-delay: -3.3s; }
.globe-btn:hover .globe-hold, .globe-btn:focus-visible .globe-hold { animation-play-state: paused; }
.globe-hold-sm { width: 4.25rem; height: 4.25rem; animation: none; flex: none; }
.globe-spin { position: absolute; inset: 0; border-radius: 999px; background: conic-gradient(from 0deg, transparent 0 58%, rgba(201,164,74,0.75) 76%, transparent 88%); -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px)); mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px)); animation: spin 8s linear infinite; }
.globe-photo { position: absolute; z-index: 1; left: 50%; top: 50%; width: 94%; height: auto; aspect-ratio: 1; translate: -50% -50%; border-radius: 999px; object-fit: cover; box-shadow: 0 12px 28px -14px rgba(8, 12, 24, 0.85); animation: photo-drift 14s ease-in-out infinite; }
.globe-btn:nth-child(2) .globe-spin { animation-duration: 11s; animation-direction: reverse; }
.globe-btn:nth-child(3) .globe-spin { animation-duration: 6.5s; }
.globe-pos-4 .globe-hold { animation-duration: 6.1s; animation-delay: -2.6s; }
.globe-pos-4 .globe-spin { animation-duration: 9.5s; animation-direction: reverse; }
.globe-copy { margin-top: 0.28rem; width: 100%; padding: 0.28rem 0.5rem 0.32rem; border-radius: 0.65rem; background: #fffdf8; border: 1px solid rgba(30, 42, 74, 0.14); box-shadow: 0 8px 18px -12px rgba(30, 42, 74, 0.28); text-align: center; }
@media (min-width: 1024px) {
  .globe-copy { padding: 0.32rem 0.6rem 0.36rem; }
}
.globe-pos-1,
.globe-pos-2,
.globe-pos-3,
.globe-pos-4 { width: 100%; max-width: 100%; box-sizing: border-box; }
@media (min-width: 1024px) {
  .globe-pos-1,
  .globe-pos-2,
  .globe-pos-3,
  .globe-pos-4 { width: 16.25rem; }
}
.globe-pos-1 .globe-drop { background: #9ecaaa; border: 1px solid rgba(62, 122, 78, 0.5); border-radius: 1.35rem; padding: 0.55rem 0.7rem 0.7rem; }
.globe-pos-1 .globe-copy { background: #e8f4ec; border-color: rgba(62, 122, 78, 0.45); }
.globe-pos-2 .globe-drop { background: #e4d4a0; border: 1px solid rgba(168, 138, 58, 0.5); border-radius: 1.35rem; padding: 0.55rem 0.7rem 0.7rem; }
.globe-pos-2 .globe-copy { background: #f8f4e4; border-color: rgba(168, 98, 70, 0.45); }
.globe-pos-3 .globe-drop { background: #8fc4dc; border: 1px solid rgba(58, 122, 158, 0.5); border-radius: 1.35rem; padding: 0.55rem 0.7rem 0.7rem; }
.globe-pos-3 .globe-copy { background: #e4f2f8; border-color: rgba(58, 122, 158, 0.45); }
.globe-pos-4 .globe-drop { background: #ebcfc0; border: 1px solid rgba(168, 98, 70, 0.42); border-radius: 1.35rem; padding: 0.55rem 0.7rem 0.7rem; }
.globe-pos-4 .globe-copy { background: #f8eee8; border-color: rgba(168, 98, 70, 0.4); }
.globe-name { display: block; font-family: var(--font-display), sans-serif; font-size: 0.92rem; font-weight: 700; line-height: 1.2; letter-spacing: -0.01em; color: #1e2a4a; }
.globe-cue { display: block; margin-top: 0.08rem; font-size: 0.72rem; font-weight: 600; line-height: 1.25; color: #1e2a4a; }
@media (min-width: 768px) {
  .globe-name { font-size: 1rem; }
  .globe-cue { font-size: 0.78rem; }
}
@media (min-width: 1024px) {
  .globe-name { font-size: 1.12rem; }
  .globe-cue { font-size: 0.82rem; }
}
.pitch-card { display: flex; align-items: center; gap: 1rem; cursor: pointer; border-radius: 1.25rem; border: 1px solid rgba(201,164,74,0.3); background: #fffdf8; padding: 1rem 1.1rem; color: inherit; transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), border-color 280ms ease, background-color 280ms ease; }
.pitch-card:hover, .pitch-card:focus-visible { transform: translateY(-6px); border-color: #c9a44a; background: #fff; }
.slot-pop { animation: slot-pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
.slot-tile { display: flex; flex-direction: column; align-items: flex-start; gap: 0.4rem; border-radius: 1rem; border: 1px solid rgba(201,164,74,0.3); background: #fffdf8; padding: 0.95rem 0.8rem; text-align: left; color: #1e2a4a; cursor: pointer; transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 240ms ease; }
.slot-tile:hover:not(:disabled), .slot-tile:focus-visible { transform: translateY(-4px); border-color: #c9a44a; }
.slot-tile.is-taken { cursor: not-allowed; border-color: #a83c36; background: #d4a49c; color: #4a1816; box-shadow: inset 0 0 0 1px rgba(74, 24, 22, 0.18); }
.offer-card { transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), border-color 280ms ease, background-color 280ms ease, box-shadow 280ms ease; }
.offer-card:hover, .offer-card:focus-visible { transform: translateY(-6px); border-color: #c9a44a; }
.offer-card[aria-pressed="true"] { transform: translateY(-6px); box-shadow: 0 16px 32px -24px rgba(28,36,56,0.45); }
.commit-dock { animation: dock-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
.rail-line { display: block; height: 1px; width: 1.25rem; background: rgba(30,42,74,0.12); }
.rail-line.is-done { background: #c9a44a; transform-origin: left center; animation: gold-draw 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
.sheen-btn { position: relative; overflow: hidden; cursor: pointer; }
.sheen-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.55) 48%, transparent 62%); transform: translateX(-120%); animation: sheen 0.9s 0.25s ease both; }
.dialog-in { animation: dialog-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
.veil-in { animation: veil-in 0.35s ease both; }
@media (prefers-reduced-motion: reduce) {
  .gold-draw, .slot-pop, .screen-forward, .screen-back, .orbit-ring-a, .orbit-ring-b, .orbit-sat, .planet, .planet-wrap, .planet-surface, .planet-shine, .orbit-belt, .book-stars, .globe-photo, .globe-drop, .globe-hold, .globe-spin, .meridian, .book-glow, .commit-dock, .rail-line.is-done, .sheen-btn::after, .dialog-in, .veil-in { animation: none; }
  .globe-drop { opacity: 1; transform: none; }
  .book-stage, .pitch-card, .slot-tile, .offer-card, .globe-btn, .globe-hold { transition: none; }
  .globe-orbit:hover .globe-btn, .globe-orbit:focus-within .globe-btn, .globe-orbit:hover .globe-btn:hover, .globe-orbit:focus-within .globe-btn:focus-visible, .pitch-card:hover, .pitch-card:focus-visible, .slot-tile:hover:not(:disabled), .offer-card:hover, .offer-card:focus-visible, .offer-card[aria-pressed="true"] { transform: none; }
}
`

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

