"use client"

import { useState, useTransition, type FormEvent } from "react"

import type { CaveArticle } from "@/modules/stock/service"

export type BulkResult = { error?: string; notice?: string }
export type BulkEntry = { id: string; quantity: number }

const COUNT = /^\d{1,6}$/

// Première prise d'inventaire de plusieurs boissons en une seule fois :
// on coche les boissons, on note le nombre de chacune, puis on enregistre.
export function BulkInventory({
  articles,
  shelf,
  onSave,
}: {
  articles: CaveArticle[]
  shelf: (supplier: string) => string
  onSave: (entries: BulkEntry[]) => Promise<BulkResult>
}) {
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [same, setSame] = useState("")
  const [message, setMessage] = useState<BulkResult | null>(null)
  const [pending, startTransition] = useTransition()

  const ids = articles.map((article) => article.id)
  const chosen = ids.filter((id) => picked[id] !== undefined)
  const allChosen = ids.length > 0 && chosen.length === ids.length
  const missing = chosen.filter((id) => !COUNT.test(picked[id].trim()))
  const ready = chosen.length > 0 && missing.length === 0

  function toggle(id: string, on: boolean) {
    setMessage(null)
    setPicked((current) => {
      const next = { ...current }
      if (on) next[id] = next[id] ?? ""
      else delete next[id]
      return next
    })
  }

  function toggleAll(on: boolean) {
    setMessage(null)
    setPicked((current) => {
      const next = { ...current }
      for (const id of ids) {
        if (on) next[id] = next[id] ?? ""
        else delete next[id]
      }
      return next
    })
  }

  function write(id: string, value: string) {
    setMessage(null)
    setPicked((current) => ({ ...current, [id]: value.replace(/\D/g, "").slice(0, 6) }))
  }

  function applySame() {
    if (!COUNT.test(same.trim())) return
    setMessage(null)
    setPicked((current) => {
      const next = { ...current }
      for (const id of ids) if (next[id] !== undefined) next[id] = same.trim()
      return next
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || pending) return
    const entries = chosen.map((id) => ({ id, quantity: Number(picked[id].trim()) }))
    startTransition(async () => {
      const result = await onSave(entries)
      setMessage(result)
      if (!result.error) {
        setPicked({})
        setSame("")
      }
    })
  }

  if (articles.length === 0) return <p className="mt-3 text-sm text-[#6b645c]">Aucune boisson à inventorier.</p>

  return (
    <form onSubmit={submit} className="mt-3 overflow-hidden rounded-2xl bg-[#fffdf8] ring-1 ring-[#1e2a4a]/10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#1e2a4a]/10 px-4 py-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#1e2a4a]">
          <input type="checkbox" checked={allChosen} onChange={(event) => toggleAll(event.target.checked)} className="size-4 accent-[#1e2a4a]" />
          Tout choisir
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#6b645c]">Même nombre pour la sélection</span>
          <input
            value={same}
            onChange={(event) => setSame(event.target.value.replace(/\D/g, "").slice(0, 6))}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                applySame()
              }
            }}
            inputMode="numeric"
            aria-label="Même nombre pour toutes les boissons choisies"
            placeholder="0"
            className="h-8 w-16 rounded-lg border border-[#1e2a4a]/15 px-2 text-sm"
          />
          <button
            type="button"
            onClick={applySame}
            disabled={chosen.length === 0 || !COUNT.test(same.trim())}
            className="h-8 cursor-pointer rounded-full px-3 text-xs text-[#1e2a4a] ring-1 ring-[#1e2a4a]/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Appliquer
          </button>
        </div>
      </div>

      <ul className="divide-y divide-[#1e2a4a]/10">
        {articles.map((article) => {
          const on = picked[article.id] !== undefined
          return (
            <li key={article.id} className={`flex items-center justify-between gap-3 px-4 py-2 ${on ? "bg-[#c9a44a]/10" : ""}`}>
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm text-[#1e2a4a]">
                <input type="checkbox" checked={on} onChange={(event) => toggle(article.id, event.target.checked)} className="size-4 shrink-0 accent-[#1e2a4a]" />
                <span className="min-w-0 truncate">
                  {article.name} <span className="text-[#6b645c]">· {shelf(article.supplier)}</span>
                </span>
              </label>
              <input
                value={picked[article.id] ?? ""}
                onChange={(event) => write(article.id, event.target.value)}
                onFocus={() => {
                  if (!on) toggle(article.id, true)
                }}
                inputMode="numeric"
                placeholder="Nombre"
                aria-label={`Inventaire ${article.name}`}
                className="h-8 w-20 shrink-0 rounded-lg border border-[#1e2a4a]/15 px-2 text-right text-sm"
              />
            </li>
          )
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1e2a4a]/10 px-4 py-3">
        <p className="text-sm text-[#6b645c]" aria-live="polite">
          {message?.error ? (
            <span className="text-[#9b2c2c]">{message.error}</span>
          ) : message?.notice ? (
            <span className="text-[#1e2a4a]">{message.notice}</span>
          ) : chosen.length === 0 ? (
            "Coche les boissons et note le nombre de chacune."
          ) : missing.length > 0 ? (
            `${chosen.length} choisie${chosen.length > 1 ? "s" : ""} · il manque le nombre pour ${missing.length}.`
          ) : (
            `${chosen.length} boisson${chosen.length > 1 ? "s" : ""} prête${chosen.length > 1 ? "s" : ""}.`
          )}
        </p>
        <button
          type="submit"
          disabled={!ready || pending}
          className="h-9 cursor-pointer rounded-full bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Enregistrement…" : chosen.length > 0 ? `Inventorier la sélection (${chosen.length})` : "Inventorier la sélection"}
        </button>
      </div>
    </form>
  )
}
