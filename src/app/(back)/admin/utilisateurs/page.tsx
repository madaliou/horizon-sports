import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { ROLES } from "@/modules/auth/permissions"
import { listUsers, parseUserListQuery } from "@/modules/users/list"

import { UsersTable } from "./users-table"

export const metadata: Metadata = {
  title: "Utilisateurs",
}

type Search = Promise<{ q?: string; page?: string; taille?: string; tri?: string; sens?: string }>

export default function UsersPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <UserList searchParams={searchParams} />
    </Suspense>
  )
}

async function UserList({ searchParams }: { searchParams: Search }) {
  const auth = await requirePagePermission("user.manage")
  const query = parseUserListQuery(await searchParams)
  const { users, total, pages, page } = await listUsers(query)

  return (
    <>
      <AdminHeading
        title="Utilisateurs"
        lede="Comptes et rôles. Ajoutez, modifiez ou supprimez un utilisateur. La suppression garde son historique."
      />
      <UsersTable
        users={users}
        roles={ROLES.map((role) => ({ code: role.code, name: role.name }))}
        isSuper={auth.roles.includes("SUPER_ADMIN")}
        currentUserId={auth.id}
        view={{ q: query.q, size: query.size, sort: query.sort, dir: query.dir, page, pages, total }}
      />
    </>
  )
}
