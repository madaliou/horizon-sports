import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { PrintSlipButton } from "@/components/admin/print-slip"
import { formatXof } from "@/lib/money"
import { requirePagePermission } from "@/lib/auth/session"
import { moveTicket } from "@/modules/orders/actions"
import { getServiceSlip } from "@/modules/orders/service"

type Params = Promise<{ reference: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { reference } = await params
  const ticket = await getServiceSlip(reference)
  return { title: ticket?.status === "PAID" ? "Reçu" : "Addition" }
}

export default function SlipPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Slip params={params} />
    </Suspense>
  )
}

async function Slip({ params }: { params: Params }) {
  await requirePagePermission("order.manage")
  const { reference } = await params
  const ticket = await getServiceSlip(reference)
  if (!ticket || ticket.status === "CANCELLED") notFound()
  const paid = ticket.status === "PAID"
  const when = paid ? ticket.paidAt ?? ticket.createdAt : ticket.createdAt
  const stamp = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(when)

  return (
    <article className="mx-auto w-full max-w-sm bg-white px-6 py-8 text-ink print:max-w-none print:px-0 print:py-0">
      <p className="text-center text-[11px] tracking-[0.16em] uppercase">Horizon Sports</p>
      <h1 className="mt-2 text-center font-display text-3xl">{paid ? "Reçu" : "Addition"}</h1>
      <p className="mt-3 text-center text-sm">
        {ticket.tableLabel ?? (ticket.remote ? "À distance" : "Sans table")}
        {ticket.takeaway ? " · À emporter" : ""}
      </p>
      <p className="text-center text-sm text-muted">
        {ticket.reference} · {stamp}
      </p>
      <ul className="mt-6">
        {ticket.items.map((item) => (
          <li key={item.id} className="flex items-baseline justify-between gap-4 border-b border-line py-2 text-sm">
            <span>
              {item.quantity} × {item.name}
            </span>
            <span className="tabular-nums">{formatXof(item.lineAmount)}</span>
          </li>
        ))}
      </ul>
      {ticket.note ? <p className="mt-3 text-sm text-muted">{ticket.note}</p> : null}
      <p className="mt-4 flex items-baseline justify-between font-display text-2xl">
        <span>Total</span>
        <span className="tabular-nums">{formatXof(ticket.totalAmount)} F CFA</span>
      </p>
      <p className="mt-2 text-center text-sm">{ticket.prepaidAt ? "Payé d’avance en ligne." : paid ? "Réglé à la caisse." : "À régler à la caisse."}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
        <PrintSlipButton />
        {!paid && (ticket.status === "IN_KITCHEN" || ticket.status === "READY") ? (
          <form action={moveTicket}>
            <input type="hidden" name="id" value={ticket.id} />
            <input type="hidden" name="action" value="pay" />
            <button type="submit" className="h-11 cursor-pointer rounded-full border border-line px-5 text-sm">
              {ticket.prepaidAt ? "Remis au client" : "Encaissé au bar"}
            </button>
          </form>
        ) : null}
        <Link href="/admin/caisse" className="text-sm underline decoration-line underline-offset-4">
          Retour à la caisse
        </Link>
      </div>
    </article>
  )
}
