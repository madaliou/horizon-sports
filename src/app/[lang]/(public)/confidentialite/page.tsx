import type { Metadata } from "next"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/confidentialite", (t) => ({
    title: t.privacy.title,
    description: t.privacy.metaDescription,
  }))
}

export default async function PrivacyPage() {
  const { t } = await getDictionary()
  return (
    <TextPage title={t.privacy.title}>
      {t.privacy.paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </TextPage>
  )
}
