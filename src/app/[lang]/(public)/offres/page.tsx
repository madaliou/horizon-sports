import type { Metadata } from "next"
import { Suspense } from "react"

import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { listPublishedPromotions } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/offres", (t) => ({ title: t.offers.title, description: t.offers.metaDescription }))
}

export default async function OffersPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<PublicSection title={t.offers.title}>{t.common.loading}</PublicSection>}>
      <OffersBody />
    </Suspense>
  )
}

async function OffersBody() {
  const { lang, t } = await getDictionary()
  const offers = await listPublishedPromotions(lang)
  return (
    <PublicSection eyebrow={t.offers.eyebrow} title={t.offers.title}>
      {offers.length === 0 ? (
        <p className="max-w-xl rounded-3xl border border-[#1e2a4a]/10 bg-[#fffdf8] px-6 py-8 text-lg leading-8">{t.offers.empty}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <li key={offer.id} className="rounded-3xl border border-[#1e2a4a]/10 bg-[#fffdf8] px-6 py-7">
              <h2 className="font-display text-3xl tracking-tight text-[#1e2a4a]">{offer.title}</h2>
              {offer.description ? <p className="mt-3 text-sm leading-6 text-[#5c6478]">{offer.description}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </PublicSection>
  )
}
