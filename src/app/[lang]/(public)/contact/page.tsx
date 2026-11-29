import type { Metadata } from "next"
import { Suspense } from "react"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { getComplexProfile } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/contact", (t) => ({ title: t.contact.title, description: t.contact.metaDescription }))
}

export default async function ContactPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<TextPage title={t.contact.title}>{t.common.loading}</TextPage>}>
      <ContactBody />
    </Suspense>
  )
}

async function ContactBody() {
  const { lang, t } = await getDictionary()
  const profile = await getComplexProfile(lang)
  const lines = [profile?.address, profile?.city, profile?.country].filter(Boolean)
  const published = Boolean(profile?.email || profile?.phone || lines.length > 0)
  return (
    <TextPage eyebrow={t.contact.eyebrow} title={t.contact.title}>
      {published ? (
        <address className="flex flex-col gap-2 not-italic">
          {lines.length > 0 ? <p>{lines.join(", ")}</p> : null}
          {profile?.phone ? <p>{profile.phone}</p> : null}
          {profile?.email ? <p>{profile.email}</p> : null}
        </address>
      ) : (
        <p>{t.contact.missing}</p>
      )}
    </TextPage>
  )
}
