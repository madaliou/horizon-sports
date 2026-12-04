import type { Metadata } from "next"
import { Suspense } from "react"

import { HomeFrame, HomeLive } from "@/components/public/home-vitrine"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/", (t) => ({ description: t.home.subtitle }))
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ parcours?: string; formule?: string; terrain?: string }> }) {
  const { t, href } = await getDictionary()
  return (
    <Suspense
      fallback={
        <HomeFrame
          t={t}
          href={href}
          slides={[]}
          places={[]}
          pitches={[]}
          book={<p className="mt-8 text-sm text-muted">{t.home.loading}</p>}
        />
      }
    >
      <HomeLive t={t} href={href} searchParams={searchParams} />
    </Suspense>
  )
}
