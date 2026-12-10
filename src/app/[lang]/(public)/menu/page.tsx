import type { Metadata } from "next"

import { MenuBoard } from "@/components/public/menu-board"
import { PublicSection } from "@/components/public/public-section"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/menu", (t) => ({ title: t.menu.title, description: t.menu.metaDescription }))
}

export default async function MenuPage() {
  const { lang, t } = await getDictionary()
  return (
    <PublicSection eyebrow={t.menu.eyebrow} title={t.menu.title} lede={t.menu.lede} compact>
      <div className="mb-4 overflow-hidden rounded-2xl md:mb-12 md:rounded-3xl">
        <img src="/images/slide/bar.jpg" alt={t.menu.eyebrow} className="h-36 w-full object-cover md:h-80" />
      </div>
      <MenuBoard lang={lang} t={t.menu} currency={t.common.currency} />
    </PublicSection>
  )
}
