import type { Metadata } from "next"
import { Suspense } from "react"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { listPublishedPromotions } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/offres", (t) => ({ title: t.offers.title, description: t.offers.metaDescription }))
}

export default async function OffersPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<TextPage title={t.offers.title}>{t.common.loading}</TextPage>}>
      <OffersBody />
    </Suspense>
  )
}

async function OffersBody() {
  const { lang, t } = await getDictionary()
  const offers = await listPublishedPromotions(lang)
  return (
    <TextPage eyebrow={t.offers.eyebrow} title={t.offers.title}>
      {offers.length === 0 ? (
        <p>{t.offers.empty}</p>
      ) : (
        <ul className="flex flex-col gap-6">
          {offers.map((offer) => (
            <li key={offer.id} className="border-t border-line pt-4">
              <h2 className="font-display text-3xl">{offer.title}</h2>
              {offer.description ? <p className="mt-2 text-muted">{offer.description}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </TextPage>
  )
}
