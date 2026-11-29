import Link from "next/link"
import type { ReactNode } from "react"

import { brand } from "@/config/brand"
import type { AccountIdentity } from "@/lib/auth/display"
import type { AuthContext } from "@/lib/auth/session"
import type { PermissionCode } from "@/modules/auth/permissions"

import { AccountMenu } from "./account-menu"
import { AdminNav } from "./admin-nav"

const NAV: { href: string; label: string; exact?: boolean; permission?: PermissionCode }[] = [
  { href: "/admin", label: "Tableau de bord", exact: true },
  { href: "/admin/complexe", label: "Le complexe", permission: "settings.manage" },
  { href: "/admin/installations", label: "Installations", permission: "settings.manage" },
  { href: "/admin/clients", label: "Clients", permission: "customer.view" },
  { href: "/admin/utilisateurs", label: "Utilisateurs", permission: "user.manage" },
]

export function AdminFrame({
  auth,
  identity,
  children,
}: {
  auth: AuthContext
  identity: AccountIdentity
  children: ReactNode
}) {
  const items = NAV.filter((item) => !item.permission || auth.permissions.has(item.permission))
  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line bg-surface/95 px-4 py-2 backdrop-blur md:px-6">
        <Link href="/admin" className="min-w-0">
          <span className="block truncate font-display text-xl tracking-tight">{brand.name}</span>
          <span className="block text-[11px] tracking-[0.16em] text-muted uppercase">Administration</span>
        </Link>
        <AccountMenu identity={identity} />
      </header>
      <div className="md:grid md:grid-cols-[240px_1fr]">
        <aside className="border-b border-line bg-surface md:sticky md:top-16 md:h-[calc(100svh-4rem)] md:border-r md:border-b-0">
          <AdminNav items={items} />
          <div className="px-5 py-4 text-sm">
            <Link href="/" className="underline decoration-line underline-offset-4">
              Voir la vitrine
            </Link>
          </div>
        </aside>
        <div className="min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</div>
      </div>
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
