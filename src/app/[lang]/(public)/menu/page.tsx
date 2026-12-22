import type { Metadata } from "next"
import { Suspense } from "react"

import { MenuBoard } from "@/components/public/menu-board"
import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { pick } from "@/i18n/config"
import { getPublishedMenu } from "@/modules/menu/board"
import { spotByToken } from "@/modules/orders/spots"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/menu", (t) => ({ title: t.menu.title, description: t.menu.metaDescription }))
}

type MenuSearch = Promise<{ table?: string | string[] }>

export default async function MenuPage({ searchParams }: { searchParams: MenuSearch }) {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<PublicSection title={t.menu.title}>{t.common.loading}</PublicSection>}>
      <MenuBody searchParams={searchParams} />
    </Suspense>
  )
}

async function MenuBody({ searchParams }: { searchParams: MenuSearch }) {
  const { lang, t } = await getDictionary()
  const { table } = await searchParams
  const token = typeof table === "string" ? table : ""
  const [menu, spot] = await Promise.all([getPublishedMenu(), token ? spotByToken(token) : null])
  return (
    <PublicSection eyebrow={t.menu.eyebrow} title={t.menu.title} lede={t.menu.lede} compact>
      <div className="mb-4 overflow-hidden rounded-2xl md:mb-12 md:rounded-3xl">
        <img src="/images/slide/bar-restaurant-5.jpg" alt={t.menu.eyebrow} className="h-36 w-full object-cover object-[center_62%] md:h-80" />
      </div>
      <MenuBoard
        lang={lang}
        t={t.menu}
        currency={t.common.currency}
        menu={menu}
        table={spot ? { token: spot.token, label: pick(lang, spot.name, spot.nameEn || spot.name) } : null}
        tableRejected={Boolean(token) && !spot}
      />
    </PublicSection>
  )
}
