import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { PlaceCard, PlaceFrame } from "@/components/public/place-card"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { listPublicFacilities } from "@/modules/facilities/public"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/galerie", (t) => ({ title: t.gallery.title, description: t.gallery.metaDescription }))
}

export default async function GalleryPage() {
  const { t } = await getDictionary()
  return (
    <section className="mx-auto flex w-full max-w-[90rem] flex-col gap-10 px-5 py-14 md:px-8 md:py-20">
      <header className="max-w-3xl">
        <span className="block h-1 w-14 bg-[#c9a44a]" />
        <h1 className="mt-4 font-display text-4xl tracking-tight text-[#1e2a4a] md:text-6xl">{t.gallery.title}</h1>
        <p className="mt-4 text-lg leading-7 text-[#5c6478]">{t.gallery.lede}</p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted">{t.common.loading}</p>}>
        <GalleryGrid />
      </Suspense>
    </section>
  )
}

async function GalleryGrid() {
  const { lang, href } = await getDictionary()
  const facilities = await listPublicFacilities(lang)
  const photos = facilities.flatMap((facility) =>
    facility.images.map((image) => ({ ...image, facility: facility.name, slug: facility.slug })),
  )
  if (photos.length === 0) {
    return (
      <ul className="grid gap-6 sm:grid-cols-2">
        {facilities.map((facility, index) => (
          <li key={facility.id} className={index === facilities.length - 1 ? "sm:col-span-2" : undefined}>
            <PlaceCard place={facility} lang={lang} index={index + 1} compact titleAs="h2" />
          </li>
        ))}
      </ul>
    )
  }
  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {photos.map((photo) => (
        <li key={photo.src}>
          <article className="group overflow-hidden rounded-2xl bg-surface ring-1 ring-ink/10">
            <Link href={photo.slug === "bar-restaurant" ? href("/menu") : href(`/installations/${photo.slug}`)}>
              <PlaceFrame name={photo.facility} code="" image={photo} />
              <p className="p-5 font-display text-2xl leading-none">{photo.facility}</p>
            </Link>
          </article>
        </li>
      ))}
    </ul>
  )
}
