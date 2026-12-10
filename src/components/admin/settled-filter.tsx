"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

const PERIODS = [
  { id: "jour", label: "Jour" },
  { id: "mois", label: "Mois" },
  { id: "annee", label: "Année" },
] as const

export function SettledFilter({
  period,
  value,
  path = "/admin/caisse",
  className = "mt-4 flex flex-wrap items-center gap-2",
}: {
  period: "jour" | "mois" | "annee"
  value: string
  path?: string
  className?: string
}) {
  const router = useRouter()
  const today = new Date()
  const todayValue = isoDay(today)
  const monthValue = todayValue.slice(0, 7)
  const yearValue = String(today.getFullYear())
  const [yearDraft, setYearDraft] = useState(value)

  useEffect(() => {
    setYearDraft(value)
  }, [value])

  function open(nextPeriod: "jour" | "mois" | "annee", nextValue: string) {
    const params = new URLSearchParams()
    params.set("periode", nextPeriod)
    if (nextPeriod === "jour") params.set("date", nextValue)
    if (nextPeriod === "mois") params.set("mois", nextValue)
    if (nextPeriod === "annee") params.set("annee", nextValue)
    router.push(`${path}?${params}`)
  }

  return (
    <div className={className}>
      <div className="flex rounded-full bg-[#fffdf8] p-1 ring-1 ring-[#1e2a4a]/10">
        {PERIODS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={period === item.id}
            onClick={() => open(item.id, item.id === "jour" ? todayValue : item.id === "mois" ? monthValue : yearValue)}
            className={
              period === item.id
                ? "h-9 cursor-pointer rounded-full bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]"
                : "h-9 cursor-pointer rounded-full px-4 text-sm text-[#1e2a4a]"
            }
          >
            {item.label}
          </button>
        ))}
      </div>
      {period === "jour" ? (
        <input
          type="date"
          value={value}
          aria-label="Jour"
          onChange={(event) => {
            if (event.target.value) open("jour", event.target.value)
          }}
          className="h-10 rounded-full border border-[#1e2a4a]/15 bg-[#fffdf8] px-3 text-sm"
        />
      ) : null}
      {period === "mois" ? (
        <input
          type="month"
          value={value}
          aria-label="Mois"
          onChange={(event) => {
            if (event.target.value) open("mois", event.target.value)
          }}
          className="h-10 rounded-full border border-[#1e2a4a]/15 bg-[#fffdf8] px-3 text-sm"
        />
      ) : null}
      {period === "annee" ? (
        <input
          type="number"
          value={yearDraft}
          min={2020}
          max={2100}
          aria-label="Année"
          onChange={(event) => {
            setYearDraft(event.target.value)
            if (/^\d{4}$/.test(event.target.value)) open("annee", event.target.value)
          }}
          className="h-10 w-28 rounded-full border border-[#1e2a4a]/15 bg-[#fffdf8] px-3 text-sm"
        />
      ) : null}
    </div>
  )
}

function isoDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
