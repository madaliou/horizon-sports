import type { Metadata } from "next"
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
      <header className="mb-8 text-center">
        <span className="mx-auto block h-1 w-12 rounded-full bg-[#c9a44a]" />
        <h1 className="mt-4 font-display text-4xl leading-none text-[#1e2a4a]">Menu</h1>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-[#2c3344]">
          Comme sur le menu public : une photo par famille, des photos rondes pour les accompagnements, et les boissons en liste. L’anglais se remplit tout seul.
        </p>
      </header>
      <MenuDesk part={part} sections={sections} houses={houses} />
    </div>
  )
}
