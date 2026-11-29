import Link from "next/link"
import { Suspense, type ReactNode } from "react"

import { brand } from "@/config/brand"
import { localePath } from "@/i18n/config"
import { getDictionary } from "@/i18n/server"
import { getAuthContext, isStaff } from "@/lib/auth/session"

import { LanguageSwitch } from "./language-switch"

export async function SiteHeader() {
  const { lang, t, href } = await getDictionary()
  const links = [
    { href: href("/a-propos"), label: t.nav.about },
    { href: href("/installations"), label: t.nav.facilities },
    { href: href("/tarifs"), label: t.nav.prices },
    { href: href("/contact"), label: t.nav.contact },
  ]
  const login = <AccountLink href={href("/connexion")} label={t.nav.login} />
  const switchFallback = (
    <Link href={localePath(lang === "fr" ? "en" : "fr", "/")} className="text-xs uppercase">
      {lang === "fr" ? "en" : "fr"}
    </Link>
  )

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 py-4">
        <Link href={href("/")} className="font-display text-xl tracking-tight">
          {brand.name}
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex" aria-label={t.nav.main}>
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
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
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none text-sm [&::-webkit-details-marker]:hidden">
              {t.nav.menu}
            </summary>
            <nav
              className="absolute right-0 mt-3 flex w-52 flex-col gap-3 border border-line bg-surface p-4 text-sm"
              aria-label={t.nav.mobile}
            >
              {links.map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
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
    <Link href={href} className="rounded-full bg-accent px-4 py-2 text-sm whitespace-nowrap text-accent-foreground">
      {label}
    </Link>
  )
}
