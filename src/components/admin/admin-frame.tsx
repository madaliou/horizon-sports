import type { ReactNode } from "react"

import type { AccountIdentity } from "@/lib/auth/display"
import type { AuthContext } from "@/lib/auth/session"
import type { PermissionCode } from "@/modules/auth/permissions"

import type { AdminIconName } from "./admin-icon"
import { AdminShell } from "./admin-shell"

const NAV: { href: string; label: string; icon: AdminIconName; exact?: boolean; permission?: PermissionCode; children?: { href: string; label: string }[] }[] = [
  { href: "/admin", icon: "dashboard", label: "Tableau de bord", exact: true },
  { href: "/admin/complexe", icon: "complexe", label: "Le complexe", permission: "settings.manage" },
  { href: "/admin/installations", icon: "installations", label: "Installations", permission: "settings.manage" },
  { href: "/admin/tarifs", icon: "tarifs", label: "Tarifs", permission: "settings.manage" },
  { href: "/admin/carte", icon: "carte", label: "Gestion menu", permission: "product.manage" },
  { href: "/admin/caisse", icon: "caisse", label: "Caisse", permission: "order.manage" },
  { href: "/admin/tables", icon: "tables", label: "Tables", permission: "order.manage" },
  { href: "/admin/service", icon: "service", label: "Service", permission: "order.manage" },
  { href: "/admin/cuisine", icon: "cuisine", label: "Cuisine", permission: "order.manage" },
  {
    href: "/admin/stock",
    icon: "stock",
    label: "Stock",
    exact: true,
    permission: "stock.manage",
    children: [
      { href: "/admin/stock/bons", label: "Bons" },
      { href: "/admin/stock/corrections", label: "Corrections" },
    ],
  },
  { href: "/admin/paiements", icon: "paiements", label: "Paiements", permission: "payment.view" },
  { href: "/admin/clients", icon: "clients", label: "Clients", permission: "customer.view" },
  { href: "/admin/utilisateurs", icon: "utilisateurs", label: "Utilisateurs", permission: "user.manage" },
  { href: "/admin/journal", icon: "journal", label: "Journal", permission: "audit.view" },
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
      {lede ? <p className="mt-3 text-base leading-7 text-[#1e2a4a]">{lede}</p> : null}
    </header>
  )
}
