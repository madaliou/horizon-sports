"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"

import { brand } from "@/config/brand"
import type { AccountIdentity } from "@/lib/auth/display"

import { AccountMenu } from "./account-menu"
import { AdminIcon } from "./admin-icon"
import { AdminNav, type AdminNavItem } from "./admin-nav"
import { ReadyWatch } from "./ready-watch"

const STORAGE_KEY = "horizon-admin-sidebar"

export function AdminShell({
  items,
  identity,
  watchKitchen = false,
  children,
}: {
  items: AdminNavItem[]
  identity: AccountIdentity
  watchKitchen?: boolean
  children: ReactNode
}) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)

  useEffect(() => {
    if (window.localStorage.getItem(STORAGE_KEY) === "hidden") setCollapsed(true)
  }, [])

  useEffect(() => {
    setDrawer(false)
  }, [pathname])

  useEffect(() => {
    if (!drawer) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawer(false)
    }
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", onKey)
    }
  }, [drawer])

  function toggleSidebar() {
    setCollapsed((current) => {
      const next = !current
      window.localStorage.setItem(STORAGE_KEY, next ? "hidden" : "shown")
      return next
    })
  }

  return (
    <div className="min-h-svh bg-[#f6f1e7] text-[#1c1915] print:bg-white">
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-[#1e2a4a]/10 bg-[#f6f1e7]/90 px-3 backdrop-blur print:hidden md:px-5">
        <Link href="/admin" className="flex min-w-0 items-center gap-2">
          <img src="/images/logo-horizon-sports.png" alt="" className="size-10" />
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate font-display text-lg tracking-tight text-[#1e2a4a]">{brand.name}</span>
            <span className="block text-[10px] tracking-[0.18em] text-[#c9a44a] uppercase">Administration</span>
          </span>
        </Link>
        <div className="ml-auto">
          <AccountMenu identity={identity} />
        </div>
      </header>
      {watchKitchen ? <ReadyWatch /> : null}

      <div className="md:flex print:block">
        <div
          className={`hidden shrink-0 print:hidden md:block motion-safe:transition-[width] motion-safe:duration-300 ${collapsed ? "w-[4.25rem]" : "w-64"}`}
          aria-hidden
        />
        <aside
          className={`fixed top-16 bottom-0 z-20 hidden overflow-hidden border-r border-[#c9a44a]/35 bg-[#3b6ba8] text-[#fffdf8] print:hidden md:flex md:flex-col motion-safe:transition-[width] motion-safe:duration-300 ${collapsed ? "w-[4.25rem]" : "w-64"}`}
        >
          <span className="block h-1 shrink-0 bg-[#c9a44a]" />
          <AdminNav key={pathname} items={items} collapsed={collapsed} />
          <StorefrontLink collapsed={collapsed} />
        </aside>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Agrandir le menu" : "Réduire le menu"}
          className={`fixed top-[130px] z-30 hidden size-6 cursor-pointer place-items-center rounded-full border border-[#c9a44a] bg-[#fffdf8] text-[#1e2a4a] shadow-sm motion-safe:transition-[left] motion-safe:duration-300 print:hidden md:grid ${collapsed ? "left-[4.25rem]" : "left-64"} -translate-x-1/2`}
        >
          <Chevron pointing={collapsed ? "right" : "left"} />
        </button>

        <button
          type="button"
          onClick={() => setDrawer(true)}
          aria-label="Ouvrir le menu"
          className="fixed top-[4.75rem] left-2 z-30 grid size-6 cursor-pointer place-items-center rounded-full border border-[#c9a44a] bg-[#fffdf8] text-[#1e2a4a] shadow-sm print:hidden md:hidden"
        >
          <Chevron pointing="right" />
        </button>

        {drawer ? (
          <div className="fixed inset-0 z-50 md:hidden print:hidden">
            <button type="button" aria-label="Fermer le menu" className="admin-veil absolute inset-0 bg-[#1c1915]/45" onClick={() => setDrawer(false)} />
            <aside className="admin-drawer relative flex h-full w-72 max-w-[85vw] flex-col bg-[#3b6ba8] text-[#fffdf8] shadow-2xl">
              <span className="block h-1 shrink-0 bg-[#c9a44a]" />
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label="Fermer le menu"
                className="absolute top-6 left-full z-10 grid size-6 -translate-x-1/2 cursor-pointer place-items-center rounded-full border border-[#c9a44a] bg-[#fffdf8] text-[#1e2a4a] shadow-sm"
              >
                <Chevron pointing="left" />
              </button>
              <AdminNav key={pathname} items={items} onNavigate={() => setDrawer(false)} />
              <StorefrontLink />
            </aside>
          </div>
        ) : null}

        <div key={pathname} className="admin-rise min-w-0 flex-1 px-5 py-8 print:p-0 md:px-10 md:py-10">
          {children}
        </div>
      </div>
    </div>
  )
}

function StorefrontLink({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="mt-auto px-3 pt-3 pb-4">
      <Link
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        title={collapsed ? "Voir la vitrine" : undefined}
        className="group flex items-center rounded-xl border border-[#f3e6b2]/60 px-3 py-3 text-base font-medium text-[#fffdf8] transition duration-300 hover:bg-white/10"
      >
        <AdminIcon name="vitrine" className={collapsed ? "" : "mr-3"} />
        <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>Voir la vitrine</span>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className={`shrink-0 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${collapsed ? "hidden" : ""}`}>
          <path d="M4 10 10 4M5.5 4H10v4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  )
}

function Chevron({ pointing }: { pointing: "left" | "right" }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className={pointing === "right" ? "rotate-180" : ""}>
      <path d="M8.5 3.5 5 7l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

