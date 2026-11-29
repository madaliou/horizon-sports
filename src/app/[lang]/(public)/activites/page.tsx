import type { Metadata } from "next"
import Link from "next/link"

import { TextPage } from "@/components/public/text-page"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/activites", (t) => ({
    title: t.activities.metaTitle,
    description: t.activities.metaDescription,
  }))
}

export default async function ActivitiesPage() {
  const { t, href } = await getDictionary()
  return (
    <TextPage eyebrow={t.activities.eyebrow} title={t.activities.title}>
      <ul className="flex flex-col gap-6">
        {t.activities.items.map((activity) => (
          <li key={activity.path} className="border-t border-line pt-4">
            <h2 className="font-display text-3xl">
              <Link href={href(activity.path)}>{activity.title}</Link>
            </h2>
            <p className="mt-2 text-muted">{activity.text}</p>
          </li>
        ))}
      </ul>
    </TextPage>
  )
}
