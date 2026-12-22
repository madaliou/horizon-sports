"use client"

import { useEffect, useMemo, useState } from "react"
import { useFormStatus } from "react-dom"
import { useRouter } from "next/navigation"

import { countMany, countStock, keepBon, sendBon, takeDelivery } from "@/modules/stock/actions"
import type { CaveArticle, CaveBon, CaveCorrection, CaveMove } from "@/modules/stock/service"

import { BulkInventory } from "./bulk-inventory"

const BON_STATUS = { DRAFT: "Brouillon", SENT: "Envoyé", PARTIAL: "Reçu en partie", RECEIVED: "Reçu", CANCELLED: "Annulé" }

export function CaveDesk({ articles, bons, moves }: { articles: CaveArticle[]; bons: CaveBon[]; moves: CaveMove[] }) {
  const router = useRouter()
  const { saveCount, saveMany, countError, live } = useCounts(articles)
  const [query, setQuery] = useState("")
  const [deliveryError, setDeliveryError] = useState<Record<string, string>>({})
  async function saveDelivery(formData: FormData) {
    const orderId = String(formData.get("orderId") ?? "")
    setDeliveryError((current) => ({ ...current, [orderId]: "" }))
    const result = await takeDelivery(formData)
    if (result?.error || !result?.received) {
      setDeliveryError((current) => ({ ...current, [orderId]: result?.error ?? "L'entrée n'a pas été enregistrée." }))
      return
    }
    router.refresh()
  }
  const needle = query.trim().toLowerCase()
  const match = (article: CaveArticle) => article.name.toLowerCase().includes(needle)
  const shown = useMemo(
    () => live.filter((article) => article.tracked && article.name.toLowerCase().includes(needle)).sort((a, b) => a.onHand - b.onHand || a.name.localeCompare(b.name, "fr")),
    [live, needle],
  )
  const available = live.filter((article) => article.tracked).length
  const waiting = live.filter((article) => !article.tracked && match(article))
  const proposal = articles.filter((article) => article.toOrder > 0)

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="font-display text-4xl text-[#1e2a4a] tabular-nums">
          {available}
          <span className="ml-2 font-sans text-base text-[#6b645c]">boisson{available > 1 ? "s" : ""} disponible{available > 1 ? "s" : ""}</span>
        </p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Chercher une boisson"
          aria-label="Chercher une boisson"
          className="h-10 w-full rounded-full border border-[#1e2a4a]/15 px-4 text-sm sm:w-64"
        />
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 text-sm text-[#6b645c]">{available === 0 ? "Aucune boisson en stock." : "Aucune boisson ne correspond."}</p>
      ) : (
        <ul className="mt-5 grid items-start gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {shown.map((article) => {
            const low = article.threshold > 0 && article.onHand < article.threshold
            return (
              <li key={article.id} className="overflow-hidden rounded-xl bg-[#fffdf8] ring-1 ring-[#1e2a4a]/10">
                <span className={`block h-0.5 ${low ? "bg-[#c9a44a]" : "bg-[#3b6ba8]"}`} />
                <div className="px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg leading-tight text-[#1e2a4a]">{article.name}</h2>
                      <p className="truncate text-[11px] text-[#6b645c]">{shelfName(article.supplier)} · {article.detail}</p>
                    </div>
                    <p className="font-display text-3xl leading-none text-[#1e2a4a] tabular-nums">{article.onHand}</p>
                  </div>
                  <details className="mt-1.5" open={Boolean(countError[article.id])}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                      <span className={`text-[11px] ${low ? "text-[#8a6a1c]" : "text-[#6b645c]"}`}>{low ? `Stock faible · min. ${article.threshold}` : "disponible"}</span>
                      <span className="rounded-full px-2 py-0.5 text-xs text-[#1e2a4a] ring-1 ring-[#1e2a4a]/15 hover:bg-[#1e2a4a]/5">Corriger</span>
                    </summary>
                    <form action={saveCount} className="mt-2">
                      <input type="hidden" name="id" value={article.id} />
                      <div className="flex items-center gap-1.5">
                        <input key={`${article.id}-${article.onHand}`} name="quantity" required inputMode="numeric" defaultValue={article.onHand} aria-label={`Corriger ${article.name}`} className="h-8 w-16 rounded-lg border border-[#1e2a4a]/15 px-2 text-sm" />
                        <Commit label="Enregistrer" quiet />
                      </div>
                      <input name="reason" required minLength={3} maxLength={180} placeholder="Motif : casse, écart de comptage…" aria-label={`Motif ${article.name}`} className="mt-1.5 h-8 w-full rounded-lg border border-[#1e2a4a]/15 px-2 text-sm" />
                      {countError[article.id] ? <p className="mt-1 text-xs text-[#9a3b2f]">{countError[article.id]}</p> : null}
                    </form>
                  </details>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {proposal.length > 0 ? (
        <form action={keepBon} className="mt-8 overflow-hidden rounded-2xl bg-[#3b6ba8] text-[#fffdf8]">
          <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-4">
            <div>
              <h2 className="font-display text-2xl">À commander</h2>
              <p className="text-sm text-[#fffdf8]/90">Ces boissons sont sous leur minimum.</p>
            </div>
            <Commit label="Créer le bon" light />
          </div>
          <ul className="divide-y divide-[#f6edd0]/15 border-t border-[#f6edd0]/15">
            {proposal.map((article) => (
              <li key={article.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span>
                  <span className="block">{article.name}</span>
                  <span className="text-xs text-[#fffdf8]/90">stock {article.onHand} · minimum {article.threshold}</span>
                </span>
                <span className="flex items-center gap-2">
                  <input type="hidden" name="productId" value={article.id} />
                  <input name="qty" required inputMode="numeric" defaultValue={article.toOrder} aria-label={`À commander ${article.name}`} className="h-8 w-14 rounded-lg border border-[#f6edd0]/30 bg-transparent px-2 text-right text-sm" />
                </span>
              </li>
            ))}
          </ul>
        </form>
      ) : null}

      {bons.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-display text-2xl text-[#1e2a4a]">Livraisons à entrer</h2>
          <p className="mt-1 text-sm text-[#6b645c]">La quantité reçue s’ajoute au stock déjà noté. S’il reste des bouteilles de l’ancien stock, inventorie-les avant.</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {bons.map((bon) => (
              <article key={bon.id} className="rounded-2xl bg-[#fffdf8] px-4 py-4 ring-1 ring-[#1e2a4a]/10">
                <p className="text-xs text-[#6b645c]">{bon.number} · {BON_STATUS[bon.status]} · {shelfName(bon.supplier)} · {bon.when}{bon.author ? ` · ${bon.author}` : ""}</p>
                <form action={saveDelivery} className="mt-2">
                  <input type="hidden" name="orderId" value={bon.id} />
                  <ul>
                    {bon.items.map((item) => {
                      const noted = articles.find((article) => article.id === item.productId)
                      const left = Math.max(0, item.ordered - item.received)
                      return (
                        <li key={item.id} className="border-t border-[#1e2a4a]/10 py-3 text-sm first:border-t-0">
                          <p className="text-[#1e2a4a]">{item.name}</p>
                          <p className="text-xs text-[#6b645c]">Commandé {item.ordered} · déjà reçu {item.received} · reste {left}</p>
                          <p className="text-xs text-[#6b645c]">{noted?.tracked ? `Stock noté : ${noted.onHand}` : "Pas encore inventoriée"}</p>
                          <label className="mt-2 flex items-center justify-between gap-3 text-xs text-[#6b645c]">
                            Quantité reçue
                            <input type="hidden" name="itemId" value={item.id} />
                            <input name="got" required inputMode="numeric" defaultValue={left} aria-label={`Entrée ${item.name}`} className="h-9 w-24 rounded-lg border border-[#1e2a4a]/20 px-2 text-right text-sm text-[#1e2a4a]" />
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Commit label="Entrer en stock" />
                    {deliveryError[bon.id] ? <p className="text-xs text-[#9a3b2f]">{deliveryError[bon.id]}</p> : null}
                  </div>
                </form>
                {bon.status === "DRAFT" ? (
                  <form action={sendBon} className="mt-2">
                    <input type="hidden" name="orderId" value={bon.id} />
                    <Commit label="Bon envoyé" quiet />
                  </form>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <details className="mt-10">
        <summary className="cursor-pointer font-display text-2xl text-[#1e2a4a]">Pas encore inventoriées · {waiting.length}</summary>
        <p className="mt-2 text-sm text-[#6b645c]">Coche plusieurs boissons, note le nombre de chacune, puis inventorie-les en une fois. Elles apparaissent ensuite dans le stock.</p>
        <BulkInventory articles={waiting} shelf={shelfName} onSave={saveMany} />
      </details>

      {moves.length > 0 ? (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm text-[#6b645c]">Derniers mouvements</summary>
          <ul className="mt-2 divide-y divide-[#1e2a4a]/10">
            {moves.map((move) => (
              <li key={move.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span className="text-[#6b645c]">{move.when} · {move.label}{move.author ? ` · ${move.author}` : ""}{move.detail ? ` · ${move.detail}` : ""}</span>
                <span className="text-[#1e2a4a]">{move.name} · {move.quantity} · stock {move.balance}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  )
}

export function CaveOrders({ bons }: { bons: CaveBon[] }) {
  if (bons.length === 0) return <p className="text-sm text-[#6b645c]">Aucun bon de commande.</p>
  return (
    <ul className="divide-y divide-[#1e2a4a]/10 rounded-2xl bg-[#fffdf8] px-4 ring-1 ring-[#1e2a4a]/10">
      {bons.map((bon) => (
        <li key={bon.id} className="py-3 text-sm">
          <p className="text-[#1e2a4a]">{bon.number} · {BON_STATUS[bon.status]} · {shelfName(bon.supplier)}</p>
          <p className="text-xs text-[#6b645c]">{bon.when}{bon.author ? ` · ${bon.author}` : ""}</p>
          <ul className="mt-1">
            {bon.items.map((item) => (
              <li key={item.id} className="text-[#6b645c]">{item.name} · commandé {item.ordered} · reçu {item.received}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}

export function CaveCorrections({ corrections }: { corrections: CaveCorrection[] }) {
  if (corrections.length === 0) return <p className="text-sm text-[#6b645c]">Aucune correction enregistrée.</p>
  return (
    <ul className="divide-y divide-[#1e2a4a]/10 rounded-2xl bg-[#fffdf8] px-4 ring-1 ring-[#1e2a4a]/10">
      {corrections.map((correction) => (
        <li key={correction.id} className="py-3 text-sm">
          <p className="text-[#1e2a4a]">{correction.name} · {correction.before} → {correction.after}</p>
          <p className="text-[#6b645c]">{correction.reason}</p>
          <p className="text-xs text-[#6b645c]">{correction.when}{correction.author ? ` · ${correction.author}` : ""}</p>
        </li>
      ))}
    </ul>
  )
}

function useCounts(articles: CaveArticle[]) {
  const router = useRouter()
  const [overrides, setOverrides] = useState<Record<string, number>>({})
  const [countError, setCountError] = useState<Record<string, string>>({})
  const live = useMemo(
    () => articles.map((article) => (overrides[article.id] === undefined ? article : { ...article, onHand: overrides[article.id], tracked: true })),
    [articles, overrides],
  )
  useEffect(() => {
    setOverrides((current) => {
      const next = { ...current }
      let changed = false
      for (const [id, quantity] of Object.entries(current)) {
        const article = articles.find((item) => item.id === id)
        if (article?.tracked && article.onHand === quantity) {
          delete next[id]
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [articles])
  async function saveCount(formData: FormData) {
    const id = String(formData.get("id") ?? "")
    const quantity = Number(formData.get("quantity"))
    if (!id || !Number.isInteger(quantity) || quantity < 0) return
    setCountError((current) => ({ ...current, [id]: "" }))
    setOverrides((current) => ({ ...current, [id]: quantity }))
    const result = await countStock(formData)
    if (result?.error) {
      setOverrides((current) => {
        const next = { ...current }
        delete next[id]
        return next
      })
      setCountError((current) => ({ ...current, [id]: result.error ?? "" }))
      return
    }
    router.refresh()
  }
  async function saveMany(entries: { id: string; quantity: number }[]): Promise<{ error?: string; notice?: string }> {
    const ids = entries.map((entry) => entry.id)
    setOverrides((current) => ({ ...current, ...Object.fromEntries(entries.map((entry) => [entry.id, entry.quantity])) }))
    const forget = (list: string[]) =>
      setOverrides((current) => {
        const next = { ...current }
        for (const id of list) delete next[id]
        return next
      })
    let result: Awaited<ReturnType<typeof countMany>>
    try {
      result = await countMany(entries)
    } catch {
      forget(ids)
      return { error: "L'inventaire n'a pas été enregistré." }
    }
    if (result.error) {
      forget(ids)
      return { error: result.error }
    }
    const counted = result.counted ?? []
    forget(ids.filter((id) => !counted.includes(id)))
    router.refresh()
    const done = `${counted.length} boisson${counted.length > 1 ? "s" : ""} inventoriée${counted.length > 1 ? "s" : ""}.`
    return { notice: result.skipped?.length ? `${done} Déjà inventoriée : ${result.skipped.join(", ")}.` : done }
  }
  return { saveCount, saveMany, countError, live }
}

function Commit({ label, quiet = false, light = false }: { label: string; quiet?: boolean; light?: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className={
        light
          ? "h-8 cursor-pointer rounded-full bg-[#c9a44a] px-3 text-xs text-[#1e2a4a] disabled:cursor-wait"
          : quiet
            ? "h-8 cursor-pointer rounded-full px-3 text-xs text-[#1e2a4a] ring-1 ring-[#1e2a4a]/15 disabled:cursor-wait"
            : "h-8 cursor-pointer rounded-full bg-[#3b6ba8] px-3 text-xs text-[#fffdf8] disabled:cursor-wait"
      }
    >
      {pending ? "…" : label}
    </button>
  )
}

function shelfName(supplier: string) {
  if (supplier === "Groupe BB") return "BB"
  if (supplier === "Groupe SNB") return "SNB"
  return supplier
}
