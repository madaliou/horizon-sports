import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { getComplexProfile } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/contact", (t) => ({ title: t.contact.title, description: t.contact.metaDescription }))
}

export default async function ContactPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<PublicSection title={t.contact.title}>{t.common.loading}</PublicSection>}>
      <ContactBody />
    </Suspense>
  )
}

async function ContactBody() {
  const { lang, t, href } = await getDictionary()
  const profile = await getComplexProfile(lang)
  const lines = [profile?.address, profile?.city, profile?.country].filter(Boolean)
  const published = Boolean(profile?.email || profile?.phone || lines.length > 0)
  return (
    <PublicSection eyebrow={t.contact.eyebrow} title={t.contact.title}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-[#1e2a4a] px-6 py-8 text-[#f6edd0]">
          {published ? (
            <address className="flex flex-col gap-2 text-lg not-italic leading-8">
              {lines.length > 0 ? <p>{lines.join(", ")}</p> : null}
              {profile?.phone ? <p>{profile.phone}</p> : null}
              {profile?.email ? <p>{profile.email}</p> : null}
            </address>
          ) : (
            <p className="text-lg leading-8">{t.contact.missing}</p>
          )}
        </div>
        <div className="flex flex-col justify-between rounded-3xl border border-[#1e2a4a]/10 bg-[#fffdf8] px-6 py-8">
          <p className="text-lg leading-8 text-[#1c1915]">{t.home.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`${href("/")}#reserver`} className="inline-flex h-9 items-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]">
              {t.nav.bookings}
            </Link>
            <Link href={href("/menu")} className="inline-flex h-9 items-center rounded-lg border border-[#1e2a4a]/15 px-4 text-sm text-[#1e2a4a]">
              {t.menu.see}
            </Link>
          </div>
        </div>
      </div>
    </PublicSection>
  )
}
