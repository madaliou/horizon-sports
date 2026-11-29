import type { Metadata } from "next"
import { Suspense } from "react"

import { FacilityCatalog } from "@/components/public/facility-catalog"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/", () => ({}))
}

export default async function HomePage() {
  const { t } = await getDictionary()
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-8 md:py-10">
      <header className="max-w-2xl">
        <p className="text-sm tracking-[0.18em] text-muted uppercase">{t.home.eyebrow}</p>
        <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">{t.home.title}</h1>
        <p className="mt-4 text-lg text-muted">{t.home.lede}</p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted">{t.home.loading}</p>}>
        <FacilityCatalog />
      </Suspense>
    </section>
  )
}
