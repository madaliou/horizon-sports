import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { ROLES } from "@/modules/auth/permissions"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = {
  title: "Utilisateurs",
}

const ROLE_NAME = new Map(ROLES.map((role) => [role.code, role.name]))

export default function UsersPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <UserList />
    </Suspense>
  )
}

async function UserList() {
  await requirePagePermission("user.manage")
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    orderBy: { email: "asc" },
    select: {
      id: true,
      email: true,
      status: true,
      roles: { select: { role: { select: { code: true } } } },
    },
  })
  return (
    <>
      <AdminHeading
        title="Utilisateurs"
        lede="Comptes et rôles. L’attribution se fait encore par le seed et l’inscription client."
      />
      <ul className="flex flex-col">
        {users.map((user) => (
          <li key={user.id} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[1fr_auto] sm:items-baseline">
            <span className="font-display text-2xl">{user.email}</span>
            <span className="text-sm text-muted">
              {user.roles.map((link) => ROLE_NAME.get(link.role.code as (typeof ROLES)[number]["code"]) ?? link.role.code).join(", ")}
              {" · "}
              {user.status === "ACTIVE" ? "Actif" : user.status === "SUSPENDED" ? "Suspendu" : "Invité"}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
