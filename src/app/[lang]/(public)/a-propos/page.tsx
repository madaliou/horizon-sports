import type { Metadata } from "next"
import { Suspense } from "react"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { getComplexProfile } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/a-propos", (t) => ({ title: t.about.title, description: t.about.metaDescription }))
}

export default async function AboutPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<TextPage title={t.about.title}>{t.common.loading}</TextPage>}>
      <AboutBody />
    </Suspense>
  )
}

async function AboutBody() {
  const { lang, t } = await getDictionary()
  const profile = await getComplexProfile(lang)
  return (
    <TextPage eyebrow={t.about.eyebrow} title={profile?.name ?? t.about.title}>
      <p>{profile?.description}</p>
      <p>{t.about.text}</p>
    </TextPage>
  )
}
