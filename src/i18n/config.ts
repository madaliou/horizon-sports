export const locales = ["fr", "en"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "fr"

export function hasLocale(value: string | undefined): value is Locale {
  return locales.includes(value as Locale)
}

export function localePath(lang: Locale, path: string) {
  if (lang === defaultLocale) return path
  return path === "/" ? "/en" : `/en${path}`
}

export function stripLocale(pathname: string) {
  for (const locale of locales) {
    if (pathname === `/${locale}`) return "/"
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1)
  }
  return pathname
}

export function pick<T>(lang: Locale, fr: T, en: T | null | undefined): T {
  if (lang === "en" && en !== null && en !== undefined && en !== "") return en
  return fr
}
