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
    <footer className="border-t border-[#c9a44a]/35 bg-[#3b6ba8] text-[#fffdf8]">
      <div className="mx-auto grid w-full max-w-[90rem] gap-10 px-5 py-14 md:grid-cols-3 md:px-8">
        <div className="flex flex-col gap-4">
          <p className="font-display text-2xl text-[#f3e6b2]">{brand.name}</p>
          <Suspense fallback={<p className="text-base text-[#fffdf8]">{t.common.loading}</p>}>
            <FooterProfile lang={lang} t={t} />
          </Suspense>
        </div>
        <nav className="flex flex-col gap-3 text-base leading-7 [&_a]:transition [&_a]:hover:text-[#f3e6b2]" aria-label={t.footer.explore}>
          <Link href={href("/activites")}>{t.footer.activities}</Link>
          <Link href={href("/offres")}>{t.footer.offers}</Link>
          <Link href={href("/galerie")}>{t.footer.gallery}</Link>
          <Link href={href("/menu")}>{t.footer.menu}</Link>
          <Link href={href("/faq")}>{t.footer.faq}</Link>
        </nav>
        <nav className="flex flex-col gap-3 text-base leading-7 [&_a]:transition [&_a]:hover:text-[#f3e6b2]" aria-label={t.footer.info}>
          <Link href={`${href("/")}#reserver`}>{t.nav.bookings}</Link>
          <Link href={href("/tarifs")}>{t.nav.prices}</Link>
          <Link href={href("/a-propos")}>{t.footer.about}</Link>
          <Link href={href("/contact")}>{t.footer.contact}</Link>
          <Link href={href("/recu")}>{t.footer.receipt}</Link>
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
    <div className="flex flex-col gap-2 text-base leading-7 text-[#fffdf8]">
      <p>{profile?.slogan ?? t.footer.tagline}</p>
      {place ? <p>{place}</p> : <p>{t.footer.noAddress}</p>}
      {profile?.phone ? <p>{profile.phone}</p> : null}
      {profile?.email ? <p>{profile.email}</p> : null}
    </div>
  )
}
