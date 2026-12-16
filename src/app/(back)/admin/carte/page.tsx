import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { MenuDesk } from "@/components/admin/menu-desk"
import { requirePagePermission } from "@/lib/auth/session"
import { getAdminMenu } from "@/modules/menu/board"

export const metadata: Metadata = { title: "Menu" }

type SearchParams = Promise<{ part?: string }>

export default function MenuAdminPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <MenuAdmin searchParams={searchParams} />
    </Suspense>
  )
}

async function MenuAdmin({ searchParams }: { searchParams: SearchParams }) {
  await requirePagePermission("product.manage")
  const query = await searchParams
  const part = query.part === "bar" ? "BAR" : "RESTAURANT"
  const sections = await getAdminMenu(part)
  const houses: { id: string; title: string }[] = []
  const seen = new Set<string>()
  for (const section of sections) {
    if (!section.house || seen.has(section.house)) continue
    seen.add(section.house)
    houses.push({ id: section.house, title: section.houseTitleFr || section.titleFr })
  }
  return (
    <div className="mx-auto w-full max-w-[90rem]">
      <header className="mb-6">
        <span className="block h-1 w-12 rounded-full bg-[#c9a44a]" />
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h1 className="font-display text-4xl leading-none text-[#1e2a4a]">Menu</h1>
          <Link href="/menu" className="text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
            Voir le menu
          </Link>
        </div>
      </header>
      <MenuDesk part={part} sections={sections} houses={houses} />
    </div>
  )
}
