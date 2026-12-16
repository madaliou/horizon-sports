"use client"

import Link from "next/link"
import { useRef, useState, type CSSProperties, type MouseEvent } from "react"

import { formatXof } from "@/lib/money"
import type { SaleEntry, SalesLine } from "@/modules/admin/sales"

const hourFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" })
const dayFormat = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" })

export function SalesDesk({
  total,
  lines,
  entries,
}: {
  total: number
  lines: SalesLine[]
  entries: SaleEntry[]
}) {
  const [active, setActive] = useState<string>("all")
  const shown = active === "all" ? entries : entries.filter((entry) => entry.line === active)
  const current = lines.find((line) => line.id === active)
  const shownTotal = shown.reduce((sum, entry) => sum + entry.amount, 0)
  const ordered = [...lines].sort((a, b) => rankActivity(a.id) - rankActivity(b.id))
  const figures = [
    { id: "total", label: "Encaissé", value: `${formatXof(current ? shownTotal : total)} F CFA`, hint: current ? current.label : "Toutes les activités" },
    ...ordered.map((line) => ({ id: line.id, label: line.label, value: `${formatXof(line.amount)} F CFA`, hint: line.detail })),
    { id: "sales", label: "Ventes", value: String(shown.length), hint: shown.length > 1 ? "lignes" : "ligne" },
  ]

  return (
    <div className="mt-6 flex flex-col gap-3">
      <ul className="dash-cards grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {figures.map((figure) => {
          const tone = toneFor(figure.id, figure.label)
          const hero = figure.id === "total"
          const selectable = figure.id !== "sales"
          const pressed = figure.id === "total" ? active === "all" : active === figure.id
          const body = (
            <>
              <span className="mb-3 block h-1 w-12 rounded-full" style={{ background: tone.accent }} />
              <span className="text-sm font-medium">{figure.label}</span>
              <span className="mt-2 block font-display text-3xl tracking-tight tabular-nums md:text-4xl">{figure.value}</span>
              <span className="mt-2 block text-sm leading-6">{figure.hint}</span>
            </>
          )
          const cardClass = `dash-tile flex h-full w-full flex-col rounded-2xl px-5 py-5 text-left shadow-[0_20px_44px_-28px_rgba(30,42,74,0.55)] ${pressed ? "ring-2 ring-[#c9a44a] ring-offset-2 ring-offset-[#f6f1e7]" : ""}`
          const tileStyle = {
            color: tone.ink,
            "--dash-fill": tone.fill,
            "--dash-wash": tone.wash,
            "--dash-accent": tone.accent,
          } as CSSProperties
          return (
            <li key={figure.id} className={hero ? "sm:col-span-2 xl:col-span-1" : undefined}>
              {selectable ? (
                <button
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setActive(figure.id === "total" || active === figure.id ? "all" : figure.id)}
                  className={`cursor-pointer ${cardClass}`}
                  style={tileStyle}
                >
                  {body}
                </button>
              ) : (
                <div className={cardClass} style={tileStyle}>
                  {body}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <div className="grid gap-3 lg:grid-cols-5">
        <section className="order-2 rounded-2xl bg-[#fffdf8] p-4 shadow-[0_16px_40px_-28px_rgba(30,42,74,0.55)] ring-1 ring-[#1e2a4a]/8 lg:col-span-3">
          <h2 className="font-display text-xl text-[#1e2a4a]">Encaissements</h2>
          <p className="mt-1 text-sm text-[#1e2a4a]">{current ? current.label : "Chaque ligne est une activité"}</p>
          <ul className="dash-legend mt-3 flex flex-wrap gap-x-3 gap-y-1">
            {ordered.map((line) => {
              const on = !current || current.id === line.id
              const tone = toneFor(line.id, line.label)
              return (
                <li key={line.id}>
                  <button
                    type="button"
                    aria-pressed={current?.id === line.id}
                    onClick={() => setActive(current?.id === line.id ? "all" : line.id)}
                    className={`flex cursor-pointer items-center gap-1.5 text-sm ${on ? "text-[#1e2a4a]" : "text-[#1e2a4a]/70"}`}
                  >
                    <span className="dash-dot size-2 shrink-0 rounded-full" style={{ background: tone.accent, opacity: on ? 1 : 0.35, "--dash-accent": tone.accent } as CSSProperties} />
                    <span className="max-w-36 truncate">{line.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <Trend
            series={ordered
              .map((line) => ({
                id: line.id,
                label: line.label,
                detail: line.detail,
                stroke: toneFor(line.id, line.label).accent,
                entries: entries.filter((entry) => entry.line === line.id),
              }))
              .filter((line) => !current || line.id === current.id)}
          />
        </section>
        <section className="order-1 rounded-2xl bg-[#fffdf8] p-4 shadow-[0_16px_40px_-28px_rgba(30,42,74,0.55)] ring-1 ring-[#1e2a4a]/8 lg:col-span-2">
          <h2 className="font-display text-xl text-[#1e2a4a]">Activités</h2>
          <p className="mt-1 text-sm text-[#1e2a4a]">Montant, détail et part du total.</p>
          <ul className="mt-3 flex flex-col">
            {[...lines].sort((a, b) => rankActivity(a.id) - rankActivity(b.id)).map((line) => {
              const pressed = active === line.id
              const tone = toneFor(line.id, line.label)
              const part = total > 0 ? Math.round((line.amount / total) * 100) : 0
              return (
                <li key={line.id} className="border-t border-[#1e2a4a]/10 first:border-t-0">
                  <button
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setActive(pressed ? "all" : line.id)}
                    className={`w-full cursor-pointer rounded-lg px-2 py-2.5 text-left text-[#1c1915] ${pressed ? "text-[#1e2a4a]" : ""}`}
                    style={pressed ? { background: tone.wash } : undefined}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-base text-[#1e2a4a]">{line.label}</span>
                      <span className="shrink-0 font-display text-lg tabular-nums">{formatXof(line.amount)} F CFA</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-3 text-sm text-[#1e2a4a]">
                      <span>{line.detail}</span>
                      <span className="tabular-nums">{part} %</span>
                    </span>
                    <span className="dash-meter mt-1.5 block h-1 overflow-hidden rounded-full bg-[#e7e1d6]" style={{ "--dash-accent": tone.accent } as CSSProperties}>
                      <span className="block h-full rounded-full" style={{ width: `${part}%`, background: tone.accent }} />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl bg-[#fffdf8] p-4 shadow-[0_16px_40px_-28px_rgba(30,42,74,0.55)] ring-1 ring-[#1e2a4a]/8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl text-[#1e2a4a]">{current?.label ?? "Toutes les ventes"}</h2>
          <p className="text-sm text-[#1e2a4a]">
            {shown.length === 0 ? "Aucune ligne" : `${shown.length} ligne${shown.length > 1 ? "s" : ""} · ${formatXof(shownTotal)} F CFA`}
            {current ? (
              <button type="button" onClick={() => setActive("all")} className="ml-3 cursor-pointer text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
                Tout voir
              </button>
            ) : null}
          </p>
        </div>
        {shown.length === 0 ? (
          <p className="mt-4 text-base text-[#1e2a4a]">Aucune vente sur cette période.</p>
        ) : (
          <ul className="mt-2">
            {shown.map((entry) => {
              const activity = lines.find((line) => line.id === entry.line)
              const tone = toneFor(entry.line, activity?.label ?? "")
              return (
              <li key={entry.id} className="grid gap-1 border-t border-[#1e2a4a]/10 border-l-4 py-3 pl-3 transition-colors hover:bg-[#f6f1e7] sm:grid-cols-[9.5rem_1fr_auto] sm:items-center sm:gap-4" style={{ borderLeftColor: tone.accent }}>
                <p className="text-sm text-[#1e2a4a]">{entry.when}</p>
                <div className="min-w-0">
                  <p className="text-sm text-[#1e2a4a]">{activity?.label}</p>
                  {entry.href ? (
                    <Link href={entry.href} className="font-medium text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
                      {entry.title}
                    </Link>
                  ) : (
                    <p className="font-medium text-[#1e2a4a]">{entry.title}</p>
                  )}
                  <p className="text-base text-[#1e2a4a]">{entry.note}</p>
                </div>
                <p className="font-display text-xl text-[#1e2a4a] tabular-nums sm:text-right">{formatXof(entry.amount)} F CFA</p>
              </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

type Tone = { fill: string; ink: string; wash: string; accent: string }

const tones: Record<string, Tone> = {
  total: { fill: "#d4deec", ink: "#1e2a4a", wash: "#e8edf5", accent: "#2c4060" },
  sales: { fill: "#f0e4b8", ink: "#1e2a4a", wash: "#f8f1dc", accent: "#c9a44a" },
  restaurant: { fill: "#f3e6c4", ink: "#1e2a4a", wash: "#f7efd8", accent: "#c9a44a" },
  bar: { fill: "#f4dcd4", ink: "#1e2a4a", wash: "#f8ebe6", accent: "#c17a55" },
  gym: { fill: "#d5e6e4", ink: "#1e2a4a", wash: "#e6f2f1", accent: "#4a8a86" },
  pool: { fill: "#d2e6ee", ink: "#1e2a4a", wash: "#e4f1f6", accent: "#4a8aa0" },
}

function toneFor(id: string, label: string): Tone {
  if (tones[id]) return tones[id]
  const name = label.toLowerCase()
  if (name.includes("moins grand")) return { fill: "#e4edc8", ink: "#1e2a4a", wash: "#eef3e0", accent: "#7a9a4a" }
  if (name.includes("foot")) return { fill: "#d4e8d8", ink: "#1e2a4a", wash: "#e4f0e8", accent: "#4a8a5c" }
  if (name.includes("tennis")) return { fill: "#eee6c4", ink: "#1e2a4a", wash: "#f4efd8", accent: "#b5a06a" }
  if (name.includes("basket")) return { fill: "#f3ddd0", ink: "#1e2a4a", wash: "#f8ebe4", accent: "#c4896a" }
  return { fill: "#e8ece4", ink: "#1e2a4a", wash: "#eef1e8", accent: "#c9a44a" }
}

function rankActivity(id: string) {
  if (id === "restaurant") return 0
  if (id === "bar") return 1
  return 2
}

function Trend({ series }: { series: { id: string; label: string; detail: string; stroke: string; entries: SaleEntry[] }[] }) {
  const frame = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<Tip | null>(null)
  const width = 640
  const height = 220
  const padX = 28
  const padY = 28
  const times = [...new Set(series.flatMap((line) => line.entries.map((entry) => entry.at)))].sort((a, b) => a - b)
  if (times.length === 0) return <p className="mt-8 text-base text-[#1e2a4a]">Aucune vente sur cette période.</p>

  const span = times[times.length - 1] - times[0]
  const label = (at: number) => (span > 36 * 60 * 60 * 1000 ? dayFormat.format(at) : hourFormat.format(at))
  const xOf = (at: number) => (span === 0 ? width / 2 : padX + ((at - times[0]) / span) * (width - padX * 2))
  const drawn = series.map((line) => {
    const steps = [...line.entries].sort((a, b) => a.at - b.at)
    let run = 0
    const totals = new Map<number, number>()
    const sales = new Map<number, SaleEntry[]>()
    for (const step of steps) {
      run += step.amount
      totals.set(step.at, run)
      sales.set(step.at, [...(sales.get(step.at) ?? []), step])
    }
    let current = 0
    const points = times.map((at) => {
      if (totals.has(at)) current = totals.get(at) ?? current
      return { at, total: current, sales: sales.get(at) ?? [], x: xOf(at), y: 0 }
    })
    return { ...line, points, amount: run }
  })
  const max = Math.max(...drawn.flatMap((line) => line.points.map((point) => point.total)), 1)
  for (const line of drawn) {
    for (const point of line.points) {
      point.y = height - padY - (point.total / max) * (height - padY * 2)
    }
  }
  const alone = drawn.length === 1 ? drawn[0] : null

  function show(event: MouseEvent, next: Omit<Tip, "x" | "y" | "flip">) {
    const bounds = frame.current?.getBoundingClientRect()
    if (!bounds) return
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    setTip({ ...next, x, y, flip: x > bounds.width * 0.62 })
  }

  return (
    <div ref={frame} className="relative" onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 h-52 w-full" role="img" aria-label="Cumul des encaissements par activité">
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#e7e1d6" strokeWidth="1" />
        {alone ? (
          <path
            d={`${alone.points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ")} L${alone.points[alone.points.length - 1].x} ${height - padY} L${alone.points[0].x} ${height - padY} Z`}
            fill={alone.stroke}
            opacity="0.16"
          />
        ) : null}
        {drawn.map((line) => {
          const d = line.points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ")
          const active = tip?.activity === line.label
          return (
            <path
              key={line.id}
              d={d}
              fill="none"
              stroke={line.stroke}
              strokeWidth={active ? 3.5 : line.amount > 0 ? 2.5 : 1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        })}
        {drawn.map((line) => (
          <path
            key={`${line.id}-hit`}
            data-activity={line.label}
            d={line.points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ")}
            fill="none"
            stroke="transparent"
            strokeWidth="16"
            className="cursor-pointer"
            onMouseMove={(event) => show(event, { activity: line.label })}
          />
        ))}
        {drawn.flatMap((line) =>
          line.points
            .filter((point) => point.sales.length > 0)
            .map((point) => (
              <g key={`${line.id}-${point.at}`}>
                <circle cx={point.x} cy={point.y} r="4.5" fill="#fffdf8" stroke={line.stroke} strokeWidth="2" />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="12"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseMove={(event) =>
                    show(event, {
                      activity: line.label,
                      headline: point.sales.length === 1 ? `${formatXof(point.sales[0].amount)} F CFA` : `${formatXof(point.sales.reduce((sum, sale) => sum + sale.amount, 0))} F CFA`,
                      lines: [
                        ...point.sales.flatMap((sale) => [sale.when, sale.title, sale.note]),
                        `Cumul ${formatXof(point.total)} F CFA`,
                      ],
                    })
                  }
                />
              </g>
            )),
        )}
        {times.map((at) => (
          <text key={at} x={xOf(at)} y={height - 8} textAnchor="middle" fill="#1e2a4a" fontSize="13">
            {label(at)}
          </text>
        ))}
      </svg>
      {tip ? (
        <div
          className={`pointer-events-none absolute z-20 rounded-xl bg-[#1e2a4a] px-3 py-2.5 text-[#f6edd0] shadow-[0_16px_40px_-20px_rgba(30,42,74,0.8)] ${tip.headline ? "w-60" : "w-max"}`}
          style={{ left: tip.x, top: tip.y, transform: tip.flip ? "translate(calc(-100% - 14px), -110%)" : "translate(14px, -110%)" }}
        >
          <p className={tip.headline ? "text-[11px] tracking-wide text-[#e4c56e]" : "text-sm"}>{tip.activity}</p>
          {tip.headline ? <p className="mt-1 font-display text-xl tabular-nums">{tip.headline}</p> : null}
          {tip.lines?.map((row, index) => (
            <p key={`${row}-${index}`} className="mt-0.5 text-xs text-[#f6edd0]/80">
              {row}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  )
}

type Tip = { x: number; y: number; flip: boolean; activity: string; headline?: string; lines?: string[] }
