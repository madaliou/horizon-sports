import type { ReactNode } from "react"

import type { AccountIdentity } from "@/lib/auth/display"
import type { AuthContext } from "@/lib/auth/session"
import type { PermissionCode } from "@/modules/auth/permissions"

import { AdminShell } from "./admin-shell"

const NAV: { href: string; label: string; exact?: boolean; permission?: PermissionCode; children?: { href: string; label: string }[] }[] = [
  { href: "/admin", label: "Tableau de bord", exact: true },
  { href: "/admin/complexe", label: "Le complexe", permission: "settings.manage" },
  { href: "/admin/installations", label: "Installations", permission: "settings.manage" },
  { href: "/admin/caisse", label: "Caisse", permission: "order.manage" },
  { href: "/admin/service", label: "Service", permission: "order.manage" },
  { href: "/admin/cuisine", label: "Cuisine", permission: "order.manage" },
  {
    href: "/admin/stock",
    label: "Stock",
    exact: true,
    permission: "stock.manage",
    children: [
      { href: "/admin/stock/bons", label: "Bons" },
      { href: "/admin/stock/corrections", label: "Corrections" },
    ],
  },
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
    <AdminShell items={items} identity={identity} watchKitchen={auth.permissions.has("order.manage")}>
      {children}
    </AdminShell>
  )
}

export function AdminHeading({ title, lede }: { title: string; lede?: string }) {
  return (
    <header className="mb-8 max-w-2xl">
      <span className="block h-1 w-12 rounded-full bg-[#c9a44a]" />
      <h1 className="mt-4 font-display text-4xl leading-none text-[#1e2a4a]">{title}</h1>
      {lede ? <p className="mt-3 text-[#6b645c]">{lede}</p> : null}
    </header>
  )
}
