import type { Metadata } from "next"
import { Suspense } from "react"

import { MenuBoard } from "@/components/public/menu-board"
import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"
import { getPublishedMenu } from "@/modules/menu/board"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/menu", (t) => ({ title: t.menu.title, description: t.menu.metaDescription }))
}

export default async function MenuPage() {
  const { t } = await getDictionary()
  return (
    <Suspense fallback={<PublicSection title={t.menu.title}>{t.common.loading}</PublicSection>}>
      <MenuBody />
    </Suspense>
  )
}

async function MenuBody() {
  const { lang, t } = await getDictionary()
  const menu = await getPublishedMenu()
  return (
    <PublicSection eyebrow={t.menu.eyebrow} title={t.menu.title} lede={t.menu.lede} compact>
      <div className="mb-4 overflow-hidden rounded-2xl md:mb-12 md:rounded-3xl">
        <img src="/images/slide/bar-restaurant-5.jpg" alt={t.menu.eyebrow} className="h-36 w-full object-cover object-[center_62%] md:h-80" />
      </div>
      <MenuBoard lang={lang} t={t.menu} currency={t.common.currency} menu={menu} />
    </PublicSection>
  )
}
