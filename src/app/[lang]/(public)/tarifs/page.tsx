import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { getDictionary, pageMetadata } from "@/i18n/server"
import { listPublicFacilities } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/tarifs", (t) => ({ title: t.prices.title, description: t.prices.metaDescription }))
}

export default async function PricesPage() {
  const { t } = await getDictionary()
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-16 md:py-24">
      <header className="max-w-2xl">
        <h1 className="font-display text-5xl leading-none md:text-6xl">{t.prices.title}</h1>
        <p className="mt-4 text-lg text-muted">{t.prices.lede}</p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted">{t.common.loading}</p>}>
        <PriceList />
      </Suspense>
    </section>
  )
}

async function PriceList() {
  const { lang, t, href } = await getDictionary()
  const facilities = await listPublicFacilities(lang)
  return (
    <ul className="flex flex-col border-t border-line">
      {facilities.map((facility) => (
        <li key={facility.id} className="grid gap-3 border-b border-line py-6 md:grid-cols-[16rem_1fr]">
          <h2 className="font-display text-2xl">
            <Link href={href(`/installations/${facility.slug}`)}>{facility.name}</Link>
          </h2>
          {facility.prices.length === 0 ? (
            <p className="text-muted">{t.prices.missing}</p>
          ) : (
            <ul>
              {facility.prices.map((price) => (
                <li key={price.id} className="flex justify-between gap-4 py-1 text-sm">
                  <span>{price.label}</span>
                  <span>
                    {price.amount} <span className="text-muted">{t.common.currency}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}
