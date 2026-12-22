import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { getDictionary, pageMetadata } from "@/i18n/server"
import { settlePitchPayment } from "@/modules/bookings/settle"

type Search = Promise<{ ref?: string; id?: string }>

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/paiement/reservation", (t) => ({ title: t.pitchReturn.title }))
}

export default function PitchPaymentReturnPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="px-5 py-16 text-sm text-muted">…</p>}>
      <ReturnBody searchParams={searchParams} />
    </Suspense>
  )
}

async function ReturnBody({ searchParams }: { searchParams: Search }) {
  const query = await searchParams
  const { t, href } = await getDictionary()
  const copy = t.pitchReturn
  const reference = query.ref?.trim() ?? ""
  const state = reference ? await settlePitchPayment(reference, query.id) : "missing"
  const receiptHref = `${href("/recu")}?ref=${encodeURIComponent(reference)}`
  const refreshHref = `${href("/paiement/reservation")}?ref=${encodeURIComponent(reference)}${query.id ? `&id=${encodeURIComponent(query.id)}` : ""}`
  const message =
    state === "paid"
      ? copy.paid
      : state === "pending"
        ? copy.pending
        : state === "taken"
          ? copy.taken
          : state === "failed"
            ? copy.failed
            : copy.missing

  return (
    <article className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-16 md:py-24">
      <h1 className="font-display text-5xl leading-none">{copy.title}</h1>
      <p className="text-lg leading-8 text-muted">{message}</p>
      {reference ? <p className="font-display text-3xl tracking-tight">{reference}</p> : null}
      <div className="flex flex-wrap gap-3">
        {state === "paid" ? (
          <Link href={receiptHref} className="inline-flex h-11 items-center rounded-full bg-[#3b6ba8] px-5 text-sm text-[#fffdf8]">
            {copy.receipt}
          </Link>
        ) : null}
        {state === "pending" ? (
          <a href={refreshHref} className="inline-flex h-11 items-center rounded-full bg-[#3b6ba8] px-5 text-sm text-[#fffdf8]">
            {copy.retry}
          </a>
        ) : null}
        <Link href={href("/")} className="inline-flex h-11 items-center rounded-full px-5 text-sm ring-1 ring-[#1e2a4a]/15">
          {copy.home}
        </Link>
      </div>
    </article>
  )
}
