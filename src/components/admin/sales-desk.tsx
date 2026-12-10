"use client"

import Link from "next/link"
import { useState } from "react"

import { formatXof } from "@/lib/money"
import type { SaleEntry, SalesLine } from "@/modules/admin/sales"

export function SalesDesk({ total, lines, entries }: { total: number; lines: SalesLine[]; entries: SaleEntry[] }) {
  const [active, setActive] = useState<string>("all")
  const shown = active === "all" ? entries : entries.filter((entry) => entry.line === active)
  const current = lines.find((line) => line.id === active)

  return (
    <div className="mt-6">
      <div className="overflow-hidden rounded-3xl bg-[#1e2a4a] text-[#f6edd0]">
        <span className="block h-1 bg-[#c9a44a]" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 py-6">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-[#e4c56e] uppercase">Total encaissé</p>
            <p className="mt-2 font-display text-5xl tabular-nums">
              {formatXof(total)}
              <span className="ml-2 font-sans text-sm tracking-normal text-[#f6edd0]/70">F CFA</span>
            </p>
          </div>
          <p className="max-w-sm text-sm text-[#f6edd0]/75">Le total est l’argent encaissé. La liste en dessous détaille chaque vente, y compris les réservations sans montant.</p>
        </div>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <li>
          <FilterCard label="Tout" amount={total} detail={`${entries.length} ligne${entries.length > 1 ? "s" : ""}`} pressed={active === "all"} onClick={() => setActive("all")} share={null} />
        </li>
        {lines.map((line) => (
          <li key={line.id}>
            <FilterCard
              label={line.label}
              amount={line.amount}
              detail={line.detail}
              pressed={active === line.id}
              onClick={() => setActive(line.id)}
              share={total > 0 ? Math.round((line.amount / total) * 100) : 0}
            />
          </li>
        ))}
      </ul>

      <section className="mt-4 overflow-hidden rounded-3xl bg-[#fffdf8] ring-1 ring-[#1e2a4a]/10">
        <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1e2a4a]/10 px-5 py-4">
          <h3 className="font-display text-2xl text-[#1e2a4a]">{current?.label ?? "Toutes les ventes"}</h3>
          <p className="text-sm text-[#6b645c]">{shown.length === 0 ? "Aucune ligne" : `${shown.length} ligne${shown.length > 1 ? "s" : ""}`}</p>
        </header>
        {shown.length === 0 ? (
          <p className="px-5 py-8 text-sm text-[#6b645c]">Rien à détailler sur cette période.</p>
        ) : (
          <ul>
            {shown.map((entry) => (
              <li key={entry.id} className="grid gap-1 border-b border-[#1e2a4a]/10 px-5 py-3 last:border-b-0 sm:grid-cols-[9.5rem_1fr_auto] sm:items-center sm:gap-4">
                <p className="text-xs text-[#6b645c]">{entry.when}</p>
                <div className="min-w-0">
                  {entry.href ? (
                    <Link href={entry.href} className="font-medium text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
                      {entry.title}
                    </Link>
                  ) : (
                    <p className="font-medium text-[#1e2a4a]">{entry.title}</p>
                  )}
                  <p className="truncate text-sm text-[#6b645c]">{entry.note}</p>
                </div>
                <p className="font-display text-xl text-[#1e2a4a] tabular-nums sm:text-right">{formatXof(entry.amount)} F CFA</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function FilterCard({
  label,
  amount,
  detail,
  pressed,
  onClick,
  share,
}: {
  label: string
  amount: number
  detail: string
  pressed: boolean
  onClick: () => void
  share: number | null
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={
        pressed
          ? "flex h-full w-full cursor-pointer flex-col rounded-2xl bg-[#1e2a4a] px-4 py-4 text-left text-[#f6edd0]"
          : "flex h-full w-full cursor-pointer flex-col rounded-2xl bg-[#fffdf8] px-4 py-4 text-left text-[#1e2a4a] ring-1 ring-[#1e2a4a]/10 transition hover:ring-[#c9a44a]"
      }
    >
      <span className="flex items-center justify-between gap-2">
        <span className={`text-[11px] tracking-[0.14em] uppercase ${pressed ? "text-[#e4c56e]" : "text-[#6b645c]"}`}>{label}</span>
        {share !== null ? <span className={`text-xs tabular-nums ${pressed ? "text-[#f6edd0]/70" : "text-[#6b645c]"}`}>{share} %</span> : null}
      </span>
      <span className="mt-3 font-display text-3xl tabular-nums">{formatXof(amount)}</span>
      <span className={`mt-1 text-xs ${pressed ? "text-[#f6edd0]/70" : "text-[#6b645c]"}`}>F CFA · {detail}</span>
    </button>
  )
}
