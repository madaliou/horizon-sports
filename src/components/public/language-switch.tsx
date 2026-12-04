"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { localePath, stripLocale, type Locale } from "@/i18n/config"

export function LanguageSwitch({ lang, label, title }: { lang: Locale; label: string; title: string }) {
  const target: Locale = lang === "fr" ? "en" : "fr"
  const href = localePath(target, stripLocale(usePathname()))
  return (
    <Link
      href={href}
      hrefLang={target}
      lang={target}
      title={title}
      className="rounded-full border border-[#f3e6b2]/50 px-3 py-1.5 text-xs tracking-[0.12em] text-[#f6edd0] uppercase transition hover:border-[#f3e6b2] hover:text-[#f3e6b2]"
    >
      <span aria-hidden="true">{target}</span>
      <span className="sr-only">{label}</span>
    </Link>
  )
}
