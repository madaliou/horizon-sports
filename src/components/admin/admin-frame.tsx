import Link from "next/link"
import type { ReactNode } from "react"

import { LogoutButton } from "@/components/auth/logout-button"
import { brand } from "@/config/brand"
import type { AuthContext } from "@/lib/auth/session"
import type { PermissionCode } from "@/modules/auth/permissions"

import { AdminNav } from "./admin-nav"

const NAV: { href: string; label: string; exact?: boolean; permission?: PermissionCode }[] = [
  { href: "/admin", label: "Tableau de bord", exact: true },
  { href: "/admin/complexe", label: "Le complexe", permission: "settings.manage" },
  { href: "/admin/installations", label: "Installations", permission: "settings.manage" },
  { href: "/admin/clients", label: "Clients", permission: "customer.view" },
  { href: "/admin/utilisateurs", label: "Utilisateurs", permission: "user.manage" },
]

export function AdminFrame({ auth, children }: { auth: AuthContext; children: ReactNode }) {
  const items = NAV.filter((item) => !item.permission || auth.permissions.has(item.permission))
  return (
    <div className="min-h-svh bg-background md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-svh md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-4 px-5 py-4 md:block">
          <div>
            <Link href="/admin" className="font-display text-xl tracking-tight">
              {brand.name}
            </Link>
            <p className="text-[11px] tracking-[0.16em] text-muted uppercase">Administration</p>
          </div>
        </div>
        <AdminNav items={items} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm md:flex-col md:items-start">
          <p className="max-w-full truncate text-muted">{auth.email}</p>
          <Link href="/" className="underline decoration-line underline-offset-4">
            Voir la vitrine
          </Link>
          <LogoutButton />
        </div>
      </aside>
      <div className="min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</div>
    </div>
  )
}

export function AdminHeading({ title, lede }: { title: string; lede?: string }) {
  return (
    <header className="mb-8 max-w-2xl">
      <h1 className="font-display text-4xl leading-none">{title}</h1>
      {lede ? <p className="mt-3 text-muted">{lede}</p> : null}
    </header>
  )
}
