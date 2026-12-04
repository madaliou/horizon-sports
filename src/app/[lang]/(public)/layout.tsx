import type { ReactNode } from "react"

import { ReloadAtTop } from "@/components/public/scroll-top"
import { SiteFooter } from "@/components/public/site-footer"
import { SiteHeader } from "@/components/public/site-header"
import { getDictionary } from "@/i18n/server"

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = await getDictionary()
  return (
    <div className="flex min-h-full flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:bg-surface focus:px-3 focus:py-2">
        {t.common.skipToContent}
      </a>
      <ReloadAtTop />
      <SiteHeader />
      <div id="contenu" className="flex-1">
        {children}
      </div>
      <SiteFooter />
    </div>
  )
}
