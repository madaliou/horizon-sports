import type { Metadata } from "next"
import Link from "next/link"

import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"

const photos: Record<string, string> = {
  "/installations/salle-de-gym": "/images/slide/gym.jpg",
  "/installations/piscine": "/images/slide/piscine.jpg",
  "/installations": "/images/slide/football.jpg",
  "/menu": "/images/slide/bar.jpg",
}

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/activites", (t) => ({
    title: t.activities.metaTitle,
    description: t.activities.metaDescription,
  }))
}

export default async function ActivitiesPage() {
  const { t, href } = await getDictionary()
  return (
    <PublicSection eyebrow={t.activities.eyebrow} title={t.activities.title} lede={t.activities.metaDescription}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {t.activities.items.map((activity) => (
          <li key={activity.path}>
            <Link href={href(activity.path)} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#1e2a4a]/10 bg-[#fffdf8] transition duration-300 hover:-translate-y-1">
              <img src={photos[activity.path] ?? "/images/slide/football.jpg"} alt="" className="h-48 w-full object-cover" />
              <span className="flex flex-1 flex-col px-5 py-5">
                <span className="font-display text-3xl tracking-tight text-[#1e2a4a]">{activity.title}</span>
                <span className="mt-2 text-sm leading-6 text-[#5c6478]">{activity.text}</span>
                <span className="mt-4 inline-flex items-center gap-2 text-sm text-[#1e2a4a]">
                  {t.home.see}
                  <span aria-hidden className="transition group-hover:translate-x-1">→</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8">
        <Link href={href("/menu")} className="inline-flex h-9 items-center rounded-lg bg-[#1e2a4a] px-4 text-sm text-[#f6edd0]">
          {t.menu.see}
        </Link>
      </p>
    </PublicSection>
  )
}
