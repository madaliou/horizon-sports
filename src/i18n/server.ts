import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { lang } from "next/root-params"

import { hasLocale, localePath, type Locale } from "./config"
import { dictionaryFor, type Dictionary } from "./dictionaries"

export async function getLocale(): Promise<Locale> {
  const value = await lang()
  if (!hasLocale(value)) notFound()
  return value
}

export async function getDictionary() {
  const locale = await getLocale()
  return {
    lang: locale,
    t: dictionaryFor(locale),
    href: (path: string) => localePath(locale, path),
  }
}

export function alternates(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: localePath(locale, path),
    languages: { fr: path, en: localePath("en", path), "x-default": path },
  }
}

export async function pageMetadata(
  path: string,
  select: (t: Dictionary) => { title?: string; description?: string },
): Promise<Metadata> {
  const locale = await getLocale()
  return { ...select(dictionaryFor(locale)), alternates: alternates(locale, path) }
}
