import Link from "next/link"
import { Suspense, type ReactNode } from "react"

import { brand } from "@/config/brand"
import { localePath } from "@/i18n/config"
import { getDictionary } from "@/i18n/server"
import { getAuthContext, isStaff } from "@/lib/auth/session"

import { LanguageSwitch } from "./language-switch"
import { HomeLink } from "./scroll-top"

export async function SiteHeader() {
  const { lang, t, href } = await getDictionary()
  const links = [
    { href: href("/"), label: t.nav.home },
    { href: `${href("/")}#reserver`, label: t.nav.bookings },
    { href: href("/tarifs"), label: t.nav.prices },
    { href: href("/contact"), label: t.nav.contact },
  ]
  const login = <AccountLink href={href("/connexion")} label={t.nav.login} />
  const switchFallback = (
    <Link href={localePath(lang === "fr" ? "en" : "fr", "/")} className="text-sm uppercase">
      {lang === "fr" ? "en" : "fr"}
    </Link>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-[#c9a44a]/35 bg-[#3b6ba8] text-[#fffdf8]">
      <div className="relative mx-auto flex h-[4.5rem] w-full max-w-[90rem] items-center justify-between px-5 md:px-8">
        <HomeLink href={href("/")} className="flex items-center" ariaLabel={brand.name}>
          <img src="/images/logo-horizon-sports.png" alt="" className="size-14" />
        </HomeLink>
        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 text-base lg:flex" aria-label={t.nav.main}>
          {links.map((link) =>
            link.href === href("/") ? (
              <HomeLink
                key={link.href}
                href={link.href}
                className="relative py-1 transition hover:text-[#e4c56e] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-[#e4c56e] after:transition hover:after:scale-x-100"
              >
                {link.label}
              </HomeLink>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="relative py-1 transition hover:text-[#e4c56e] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-[#e4c56e] after:transition hover:after:scale-x-100"
              >
                {link.label}
              </Link>
            ),
          )}
        </nav>
        <div className="flex items-center gap-3">
          <Suspense fallback={switchFallback}>
            <LanguageSwitch lang={lang} label={t.nav.switchTo} title={t.nav.switchLabel} />
          </Suspense>
          <Suspense fallback={login}>
            <SessionLink
              login={login}
              account={<AccountLink href={href("/compte")} label={t.nav.account} />}
              admin={<AccountLink href="/admin" label={t.nav.account} />}
            />
          </Suspense>
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none text-base [&::-webkit-details-marker]:hidden">
              {t.nav.menu}
            </summary>
            <nav
              className="absolute right-0 mt-3 flex w-56 flex-col gap-3.5 rounded-2xl border border-[#f3e6b2] bg-[#fbf6e4] p-4 text-base text-[#1e2a4a]"
              aria-label={t.nav.mobile}
            >
              {links.map((link) =>
                link.href === href("/") ? (
                  <HomeLink key={link.href} href={link.href}>
                    {link.label}
                  </HomeLink>
                ) : (
                  <Link key={link.href} href={link.href}>
                    {link.label}
                  </Link>
                ),
              )}
            </nav>
          </details>
        </div>
      </div>
    </header>
  )
}

async function SessionLink({ login, account, admin }: { login: ReactNode; account: ReactNode; admin: ReactNode }) {
  const auth = await getAuthContext()
  if (!auth) return login
  return isStaff(auth) ? admin : account
}

function AccountLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="rounded-full bg-[#f3e6b2] px-5 py-2 text-base whitespace-nowrap text-[#1e2a4a] transition hover:bg-[#ead89a]">
      {label}
    </Link>
  )
}
