import type { MetadataRoute } from "next"

import { localePath } from "@/i18n/config"
import { listPublicFacilities } from "@/modules/facilities/public"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? "http://localhost:3000"
  const paths = [
    "/",
    "/a-propos",
    "/activites",
    "/installations",
    "/tarifs",
    "/offres",
    "/galerie",
    "/contact",
    "/faq",
    "/menu",
    "/conditions",
    "/confidentialite",
    "/connexion",
    "/inscription",
  ]
  const facilities = await listPublicFacilities()
  const all = [...paths, ...facilities.map((facility) => `/installations/${facility.slug}`)]
  const url = (path: string) => `${base}${path === "/" ? "" : path}`
  return all.flatMap((path) => {
    const languages = { fr: url(path), en: `${base}${localePath("en", path)}` }
    return [
      { url: languages.fr, changeFrequency: "weekly" as const, alternates: { languages } },
      { url: languages.en, changeFrequency: "weekly" as const, alternates: { languages } },
    ]
  })
}
