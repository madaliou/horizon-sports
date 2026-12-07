import type { Metadata } from "next"
import { Suspense } from "react"

import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { getComplexProfile } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/a-propos", (t) => ({ title: t.about.title, description: t.about.metaDescription }))
}

export default async function AboutPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<PublicSection title={t.about.title}>{t.common.loading}</PublicSection>}>
      <AboutBody />
    </Suspense>
  )
}

async function AboutBody() {
  const { lang, t } = await getDictionary()
  const profile = await getComplexProfile(lang)
  return (
    <PublicSection eyebrow={t.about.eyebrow} title={profile?.name ?? t.about.title}>
      <div className="grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
        <div className="max-w-xl text-lg leading-8 text-[#1c1915]">
          {profile?.description ? <p>{profile.description}</p> : null}
          <p className={profile?.description ? "mt-4" : undefined}>{t.about.text}</p>
        </div>
        <img src="/images/slide/football.jpg" alt="" className="h-80 w-full rounded-3xl object-cover" />
      </div>
    </PublicSection>
  )
}
