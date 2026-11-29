import Link from "next/link"
import { Suspense } from "react"

import { brand } from "@/config/brand"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { getDictionary } from "@/i18n/server"
import { getComplexProfile } from "@/modules/facilities/public"

export async function SiteFooter() {
  const { lang, t, href } = await getDictionary()
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 md:grid-cols-3">
        <div className="flex flex-col gap-3">
          <p className="font-display text-2xl">{brand.name}</p>
          <Suspense fallback={<p className="text-sm text-muted">{t.common.loading}</p>}>
            <FooterProfile lang={lang} t={t} />
          </Suspense>
        </div>
        <nav className="flex flex-col gap-2 text-sm" aria-label={t.footer.explore}>
          <Link href={href("/activites")}>{t.footer.activities}</Link>
          <Link href={href("/offres")}>{t.footer.offers}</Link>
          <Link href={href("/galerie")}>{t.footer.gallery}</Link>
          <Link href={href("/faq")}>{t.footer.faq}</Link>
        </nav>
        <nav className="flex flex-col gap-2 text-sm" aria-label={t.footer.info}>
          <Link href={href("/contact")}>{t.footer.contact}</Link>
          <Link href={href("/conditions")}>{t.footer.terms}</Link>
          <Link href={href("/confidentialite")}>{t.footer.privacy}</Link>
        </nav>
      </div>
    </footer>
  )
}

async function FooterProfile({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getComplexProfile(lang)
  const place = [profile?.address, profile?.city, profile?.country].filter(Boolean).join(", ")
  return (
    <div className="flex flex-col gap-2 text-sm text-muted">
      <p>{profile?.slogan ?? t.footer.tagline}</p>
      {place ? <p>{place}</p> : <p>{t.footer.noAddress}</p>}
      {profile?.phone ? <p>{profile.phone}</p> : null}
      {profile?.email ? <p>{profile.email}</p> : null}
    </div>
  )
}
