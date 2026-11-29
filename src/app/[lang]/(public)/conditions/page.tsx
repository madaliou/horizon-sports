import type { Metadata } from "next"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/conditions", (t) => ({ title: t.terms.title, description: t.terms.metaDescription }))
}

export default async function TermsPage() {
  const { t } = await getDictionary()
  return (
    <TextPage title={t.terms.title}>
      {t.terms.paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </TextPage>
  )
}
