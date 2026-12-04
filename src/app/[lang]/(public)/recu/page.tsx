import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { pageMetadata, getDictionary } from "@/i18n/server"
import { getPublicReceipt } from "@/modules/bookings/receipt"

type Search = Promise<{ ref?: string }>

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/recu", (t) => ({ title: t.receipt.title, description: t.receipt.lede }))
}

export default async function ReceiptPage({ searchParams }: { searchParams: Search }) {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<p className="px-5 py-16 text-sm text-muted">{t.common.loading}</p>}>
      <ReceiptBody searchParams={searchParams} />
    </Suspense>
  )
}

async function ReceiptBody({ searchParams }: { searchParams: Search }) {
  const query = await searchParams
  const { lang, t, href } = await getDictionary()
  const copy = t.receipt
  const reference = query.ref?.trim() ?? ""
  const receipt = reference ? await getPublicReceipt(reference, lang) : null

  return (
    <article className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-16 md:py-24">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-5xl leading-none">{copy.title}</h1>
        <p className="text-lg leading-8 text-muted">{copy.lede}</p>
      </header>
      <form action={href("/recu")} method="get" className="flex flex-col gap-3">
        <label className="flex flex-col gap-2 text-sm">
          <span className="text-[11px] tracking-[0.16em] text-[#1e2a4a]/70 uppercase">{copy.label}</span>
          <input
            name="ref"
            defaultValue={reference}
            autoComplete="off"
            spellCheck={false}
            className="h-11 rounded-xl border border-[#1e2a4a]/15 bg-[#f6f1e7] px-3 text-[#1c1915] outline-none focus:border-[#1e2a4a]"
          />
        </label>
        <button type="submit" className="h-10 self-start rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]">
          {copy.submit}
        </button>
      </form>
      {reference && !receipt ? <p className="text-sm">{copy.missing}</p> : null}
      {receipt ? (
        <section className="rounded-2xl border border-[#1e2a4a]/10 bg-white px-5 py-5">
          <p className="text-sm text-[#1e2a4a]/70">{copy.present}</p>
          <dl className="mt-4 flex flex-col">
            {receipt.lines.map((line) => (
              <Row key={line.label} label={line.label} value={line.value} />
            ))}
          </dl>
          <a
            href={`/api/recus/${receipt.reference}?lang=${lang}`}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]"
          >
            {copy.download}
          </a>
        </section>
      ) : null}
      <Link href={href("/")} className="text-sm text-[#1e2a4a]/70">
        {copy.back}
      </Link>
    </article>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-[#1e2a4a]/10 py-3 first:border-t-0">
      <dt className="text-[11px] tracking-[0.14em] text-[#1e2a4a]/50 uppercase">{label}</dt>
      <dd className="text-right text-sm">{value}</dd>
    </div>
  )
}
