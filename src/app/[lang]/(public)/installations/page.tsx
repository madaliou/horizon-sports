import type { Metadata } from "next"
import { Suspense } from "react"

import { FacilityCatalog } from "@/components/public/facility-catalog"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/installations", (t) => ({
    title: t.facilities.metaTitle,
    description: t.facilities.metaDescription,
  }))
}

export default async function FacilitiesPage() {
  const { t } = await getDictionary()
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-8 md:py-10">
      <header className="max-w-2xl">
        <h1 className="font-display text-5xl leading-none md:text-6xl">{t.facilities.title}</h1>
        <p className="mt-4 text-lg text-muted">{t.home.lede}</p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted">{t.common.loading}</p>}>
        <FacilityCatalog />
      </Suspense>
    </section>
  )
}
