import type { Metadata } from "next"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/faq", (t) => ({ title: t.faq.title, description: t.faq.metaDescription }))
}

export default async function FaqPage() {
  const { t } = await getDictionary()
  return (
    <TextPage eyebrow={t.faq.eyebrow} title={t.faq.title}>
      {t.faq.items.map((item) => (
        <details key={item.q} className="border-t border-line py-4">
          <summary className="cursor-pointer font-medium">{item.q}</summary>
          <p className="mt-3 text-muted">{item.a}</p>
        </details>
      ))}
    </TextPage>
  )
}
