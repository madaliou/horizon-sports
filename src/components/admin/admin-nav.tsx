"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { AdminIcon, type AdminIconName } from "./admin-icon"

export type AdminNavItem = {
  href: string
  label: string
  icon?: AdminIconName
  exact?: boolean
  children?: { href: string; label: string }[]
}

export function AdminNav({ items, onNavigate, collapsed = false }: { items: AdminNavItem[]; onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname()
  const [opened, setOpened] = useState<Record<string, boolean>>({})
  return (
    <nav className="admin-nav flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-5" aria-label="Administration">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
        const childCurrent = item.children?.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`)) ?? false
        const open = !collapsed && (opened[item.href] ?? childCurrent)
        return (
          <div key={item.href}>
            {item.children?.length && !collapsed ? (
              <div className={`flex items-center rounded-lg transition-colors duration-200 ${active ? "bg-white/[0.16]" : "hover:bg-white/10"}`}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={rowClass(active, true)}
                >
                  <NavLabel item={item} active={active} collapsed={collapsed} />
                </Link>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={open ? `Replier ${item.label}` : `Déplier ${item.label}`}
                  onClick={() => setOpened((current) => ({ ...current, [item.href]: !open }))}
                  className={`mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md transition-colors ${open ? "text-[#f3e6b2]" : "text-[#fffdf8] hover:text-[#f3e6b2]"}`}
                >
                  <Chevron open={open} />
                </button>
              </div>
            ) : (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={rowClass(active)}
              >
                <NavLabel item={item} active={active} collapsed={collapsed} />
              </Link>
            )}
            {open && item.children?.length ? (
              <div className="admin-fold mt-0.5 ml-4 border-l border-[#f3e6b2]/50">
                {item.children.map((child) => {
                  const current = pathname === child.href || pathname.startsWith(`${child.href}/`)
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={onNavigate}
                      aria-current={current ? "page" : undefined}
                      className={
                        current
                          ? "relative block py-2 pr-3 pl-3 text-base font-bold text-[#fffdf8] before:absolute before:top-1.5 before:bottom-1.5 before:-left-px before:w-1 before:rounded-full before:bg-[#e4c56e]"
                          : "block py-2 pr-3 pl-3 text-base font-medium text-[#fffdf8] transition-colors hover:text-[#fffdf8]"
                      }
                    >
                      {child.label}
                    </Link>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </nav>
  )
}

function NavLabel({ item, active, collapsed }: { item: AdminNavItem; active: boolean; collapsed: boolean }) {
  return (
    <>
      {item.icon ? (
        <AdminIcon
          name={item.icon}
          className={`${collapsed ? "" : "mr-3"} transition-colors duration-200 ${active ? "text-[#f3e6b2]" : "text-[#fffdf8]"}`}
        />
      ) : null}
      <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>{item.label}</span>
    </>
  )
}

function rowClass(active: boolean, flush = false) {
  const shape = flush ? "min-w-0 flex-1 rounded-lg px-3 py-3" : "rounded-lg px-3 py-3"
  return active
    ? `relative flex items-center text-base font-bold text-[#fffdf8] transition-colors duration-200 before:absolute before:top-2 before:bottom-2 before:left-0 before:w-1 before:rounded-full before:bg-[#e4c56e] ${flush ? "" : "bg-white/[0.16]"} ${shape}`
    : `flex items-center text-base font-medium text-[#fffdf8] transition-colors duration-200 hover:text-[#fffdf8] ${flush ? "" : "hover:bg-white/10"} ${shape}`
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className={`transition-transform duration-200 ${open ? "rotate-90" : ""}`}>
      <path d="M5.5 3.5 9 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
