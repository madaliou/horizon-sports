import type { Metadata } from "next"
import type { ReactNode } from "react"

import { brand } from "@/config/brand"
import { fontClasses } from "@/lib/fonts"

import "../globals.css"

export const metadata: Metadata = {
  title: {
    default: `Administration — ${brand.name}`,
    template: `%s — ${brand.name}`,
  },
  robots: { index: false, follow: false },
}

export default function BackRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${fontClasses} h-full antialiased`}>
      <body className="min-h-full">
        <style>{`.font-display{font-weight:500;letter-spacing:-0.02em}`}</style>
        {children}
      </body>
    </html>
  )
}
