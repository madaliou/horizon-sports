"use client"

import Form from "next/form"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ReactNode } from "react"

import { formatXof } from "@/lib/money"
import type { PaymentListRow, PaymentSort, PaymentStatusFilter } from "@/modules/payments/list"

type View = {
  q: string
  size: number
  sort: PaymentSort
  dir: "asc" | "desc"
  status: PaymentStatusFilter | ""
  page: number
  pages: number
  total: number
}

const PATH = "/admin/paiements"
const DEFAULT_SIZE = 10
const SIZES = [10, 25, 50]
const STATUS_LABEL = {
  PENDING: "En attente",
  SUCCESS: "Payé",
  FAILED: "Échoué",
  CANCELLED: "Annulé",
  REFUNDED: "Remboursé",
} as const
const STATUS_STYLE = {
  PENDING: "bg-[#fbf6e4] text-[#6b5a1e]",
  SUCCESS: "bg-[#e3efe3] text-[#27502b]",
  FAILED: "bg-[#f3dede] text-[#7a2323]",
  CANCELLED: "bg-[#ece7dc] text-[#6b645c]",
  REFUNDED: "bg-[#dfe4f1] text-[#1e2a4a]",
} as const
const METHOD_LABEL = {
  FEDAPAY: "FedaPay",
  TMONEY: "T-Money",
  CASH: "Espèces",
  BANK_TRANSFER: "Virement",
  OTHER: "Autre",
} as const

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" })

function viewHref(view: View, patch: Partial<Pick<View, "q" | "size" | "sort" | "dir" | "page" | "status">>) {
  const next = { ...view, ...patch }
  const params = new URLSearchParams()
  if (next.q) params.set("q", next.q)
  if (next.size !== DEFAULT_SIZE) params.set("taille", String(next.size))
  if (next.sort !== "date") params.set("tri", next.sort)
  if (next.dir === "asc") params.set("sens", "asc")
  if (next.status) params.set("statut", next.status)
  if (next.page > 1) params.set("page", String(next.page))
  const query = params.toString()
  return query ? `${PATH}?${query}` : PATH
}

function pageNumbers(page: number, pages: number) {
  const wanted = new Set([1, pages, page - 1, page, page + 1])
  const sorted = [...wanted].filter((value) => value >= 1 && value <= pages).sort((a, b) => a - b)
  const out: (number | "gap")[] = []
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) out.push("gap")
    out.push(value)
  })
  return out
}

export function PaymentsTable({ payments, view }: { payments: PaymentListRow[]; view: View }) {
  const router = useRouter()
  const first = view.total === 0 ? 0 : (view.page - 1) * view.size + 1
  const last = Math.min(view.page * view.size, view.total)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Form action={PATH} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {view.size !== DEFAULT_SIZE ? <input type="hidden" name="taille" value={view.size} /> : null}
          {view.sort !== "date" ? <input type="hidden" name="tri" value={view.sort} /> : null}
          {view.dir === "asc" ? <input type="hidden" name="sens" value="asc" /> : null}
          <input
            type="search"
            name="q"
            defaultValue={view.q}
            key={view.q}
            placeholder="Référence, transaction, téléphone…"
            aria-label="Rechercher une transaction"
            className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm sm:max-w-md"
          />
          <select
            name="statut"
            defaultValue={view.status}
            aria-label="Filtrer par statut"
            className="h-11 rounded-full border border-line bg-surface px-4 text-sm"
          >
            <option value="">Tous les statuts</option>
            <option value="SUCCESS">Payé</option>
            <option value="PENDING">En attente</option>
            <option value="FAILED">Échoué</option>
            <option value="CANCELLED">Annulé</option>
            <option value="REFUNDED">Remboursé</option>
          </select>
          <button type="submit" className="h-11 cursor-pointer rounded-full px-4 text-sm ring-1 ring-ink/15">
            Chercher
          </button>
        </Form>
        {view.q || view.status ? (
          <Link href={PATH} className="text-sm underline decoration-line underline-offset-4">
            Effacer la recherche
          </Link>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-ink/10">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <Head label="Date" k="date" view={view} />
              <Head label="Référence" k="reference" view={view} />
              <th className="px-4 py-3 font-normal">Transaction</th>
              <th className="px-4 py-3 font-normal">Origine</th>
              <th className="hidden px-4 py-3 font-normal lg:table-cell">Téléphone</th>
              <th className="hidden px-4 py-3 font-normal md:table-cell">Moyen</th>
              <Head label="Montant" k="amount" view={view} />
              <Head label="Statut" k="status" view={view} />
              <th className="px-4 py-3 text-right font-normal">Reçu</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-muted">
                  {view.q || view.status ? "Aucun paiement ne correspond à la recherche." : "Aucun paiement."}
                </td>
              </tr>
            ) : null}
            {payments.map((payment) => (
              <tr key={payment.id} className="border-b border-line last:border-b-0">
                <td className="px-4 py-3 whitespace-nowrap text-muted">{dateFormat.format(new Date(payment.paidAt ?? payment.createdAt))}</td>
                <td className="px-4 py-3 font-medium whitespace-nowrap">{payment.reference}</td>
                <td className="px-4 py-3 whitespace-nowrap">{payment.providerRef ?? "—"}</td>
                <td className="px-4 py-3">{payment.origin}</td>
                <td className="hidden px-4 py-3 whitespace-nowrap lg:table-cell">{payment.phone ?? "—"}</td>
                <td className="hidden px-4 py-3 md:table-cell">{METHOD_LABEL[payment.method]}</td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                  {formatXof(payment.amount)} {payment.currency === "XOF" ? "F CFA" : payment.currency}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs ${STATUS_STYLE[payment.status]}`}>
                    {STATUS_LABEL[payment.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {payment.receiptHref ? (
                    <Link href={payment.receiptHref} className="underline decoration-line underline-offset-4">
                      Voir
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted" aria-live="polite">
          {view.total === 0 ? "0 paiement" : `${first} à ${last} sur ${view.total} ${view.total > 1 ? "paiements" : "paiement"}`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-muted">
            Lignes par page
            <select
              value={view.size}
              onChange={(event) => router.push(viewHref(view, { size: Number(event.target.value), page: 1 }))}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-ink"
            >
              {SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <ul className="flex items-center gap-1">
            <li>
              <PageLink href={viewHref(view, { page: view.page - 1 })} disabled={view.page <= 1} label="Page précédente">
                Précédent
              </PageLink>
            </li>
            {pageNumbers(view.page, view.pages).map((item, index) => (
              <li key={`${item}-${index}`}>
                {item === "gap" ? (
                  <span className="px-1 text-muted" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <PageLink href={viewHref(view, { page: item })} current={item === view.page} label={`Page ${item}`}>
                    {item}
                  </PageLink>
                )}
              </li>
            ))}
            <li>
              <PageLink href={viewHref(view, { page: view.page + 1 })} disabled={view.page >= view.pages} label="Page suivante">
                Suivant
              </PageLink>
            </li>
          </ul>
        </div>
      </nav>
    </>
  )
}

function PageLink({
  href,
  children,
  label,
  current = false,
  disabled = false,
}: {
  href: string
  children: ReactNode
  label: string
  current?: boolean
  disabled?: boolean
}) {
  const base = "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3"
  if (disabled) {
    return (
      <span aria-disabled="true" className={`${base} text-muted opacity-40`}>
        {children}
      </span>
    )
  }
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={current ? `${base} bg-[#3b6ba8] text-[#fffdf8]` : `${base} ring-1 ring-ink/15 hover:bg-ink/5`}
    >
      {children}
    </Link>
  )
}

function Head({ label, k, view, className = "" }: { label: string; k: PaymentSort; view: View; className?: string }) {
  const active = view.sort === k
  const nextDir = active && view.dir === "desc" ? "asc" : "desc"
  return (
    <th className={`px-4 py-3 font-normal ${className}`} aria-sort={active ? (view.dir === "asc" ? "ascending" : "descending") : "none"}>
      <Link href={viewHref(view, { sort: k, dir: active ? nextDir : k === "date" ? "desc" : "asc", page: 1 })} className="whitespace-nowrap hover:text-ink">
        {label}
        <span aria-hidden="true" className="ml-1">
          {active ? (view.dir === "asc" ? "↑" : "↓") : ""}
        </span>
      </Link>
    </th>
  )
}
