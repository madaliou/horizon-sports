import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { brand } from "@/config/brand"
import { localePath } from "@/i18n/config"
import { getDictionary, pageMetadata } from "@/i18n/server"

import { LoginFields } from "./login-fields"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/connexion", (t) => ({ title: t.auth.loginTitle }))
}

export default async function LoginPage() {
  const { lang, t, href } = await getDictionary()
  return (
    <main className="login-stage flex min-h-dvh flex-col items-center justify-center bg-[#f6f1e7] px-5 py-12 text-[#1e2a4a]">
      <style href="login-stage">{LOGIN_CSS}</style>
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href={href("/")} aria-label={brand.name} className="shrink-0">
              <img src="/images/logo-horizon-sports.png" alt="" className="size-20" />
            </Link>
            <h1 className="font-display text-4xl tracking-tight md:text-5xl">{t.auth.loginTitle}</h1>
          </div>
          <Link
            href={localePath(lang === "fr" ? "en" : "fr", "/connexion")}
            hrefLang={lang === "fr" ? "en" : "fr"}
            lang={lang === "fr" ? "en" : "fr"}
            title={t.nav.switchLabel}
            className="rounded-full border border-[#2c4060]/20 px-3 py-1.5 text-xs tracking-[0.12em] text-[#2c4060] uppercase transition hover:border-[#c9a44a] hover:text-[#1e2a4a]"
          >
            <span aria-hidden="true">{lang === "fr" ? "en" : "fr"}</span>
            <span className="sr-only">{t.nav.switchTo}</span>
          </Link>
        </div>
        <p className="mt-3 text-sm leading-6 text-[#5c6478]">{t.auth.loginLede}</p>
        <div className="mt-8 rounded-[1.75rem] border border-[#2c4060]/10 bg-[#fffdf8] p-6 shadow-[0_28px_64px_-36px_rgba(44,64,96,0.4)] md:p-8">
          <Suspense fallback={<p className="text-sm text-[#5c6478]">{t.common.loading}</p>}>
            <LoginFields strings={t.form} accountPath={href("/compte")} />
          </Suspense>
        </div>
        <p className="mt-6 text-sm text-[#5c6478]">
          {t.auth.noAccount}{" "}
          <Link href={href("/inscription")} className="text-[#2c4060] underline decoration-[#c9a44a] underline-offset-4">
            {t.auth.createAccount}
          </Link>
        </p>
        <Link href={href("/")} className="mt-8 inline-flex text-sm text-[#2c4060]/70 transition hover:text-[#2c4060]">
          ← {t.nav.home}
        </Link>
      </div>
    </main>
  )
}

const LOGIN_CSS = `
.login-stage a:focus-visible,
.login-stage button:focus-visible,
.login-stage input:focus-visible {
  outline-color: #c9a44a;
}
`
