import type { Metadata } from "next"
import type { ReactNode } from "react"

import { brand } from "@/config/brand"
import { locales } from "@/i18n/config"
import { getDictionary } from "@/i18n/server"
import { fontClasses } from "@/lib/fonts"

import "../globals.css"

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getDictionary()
  return {
    metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
    title: {
      default: brand.name,
      template: `%s — ${brand.name}`,
    },
    description: t.meta.description,
    openGraph: { locale: lang === "en" ? "en_GB" : "fr_FR", siteName: brand.name },
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { lang } = await getDictionary()
  return (
    <html lang={lang} className={`${fontClasses} h-full antialiased`}>
      <body className="min-h-full">
        <style>{`.font-display{font-weight:500;letter-spacing:-0.02em}`}</style>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var nav=performance.getEntriesByType("navigation")[0];if(nav&&nav.type==="reload"){history.scrollRestoration="manual";scrollTo(0,0)}}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  )
}
