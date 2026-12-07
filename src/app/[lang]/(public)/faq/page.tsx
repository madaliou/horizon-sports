import type { Metadata } from "next"

import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/faq", (t) => ({ title: t.faq.title, description: t.faq.metaDescription }))
}

export default async function FaqPage() {
  const { t } = await getDictionary()
  return (
    <PublicSection eyebrow={t.faq.eyebrow} title={t.faq.title} lede={t.faq.metaDescription}>
      <div className="grid gap-3">
        {t.faq.items.map((item) => (
          <details key={item.q} className="rounded-2xl border border-[#1e2a4a]/10 bg-[#fffdf8] px-5 py-4">
            <summary className="cursor-pointer font-display text-xl tracking-tight text-[#1e2a4a]">{item.q}</summary>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#5c6478]">{item.a}</p>
          </details>
        ))}
      </div>
    </PublicSection>
  )
}
