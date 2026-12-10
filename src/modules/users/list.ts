import "server-only"

import type { Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"
import { ROLES } from "@/modules/auth/permissions"

export const PAGE_SIZES = [10, 25, 50] as const
export const SORT_KEYS = ["user", "phone", "status", "lastLogin"] as const

export type UserSort = (typeof SORT_KEYS)[number]

export type UserListQuery = {
  q: string
  page: number
  size: number
  sort: UserSort
  dir: "asc" | "desc"
}

export type UserListRow = {
  id: string
  username: string | null
  email: string | null
  phone: string | null
  status: "ACTIVE" | "INVITED" | "SUSPENDED"
  roles: string[]
  lastLoginAt: string | null
}

// Lit les paramètres d'URL de façon tolérante : une valeur inconnue retombe sur la valeur par défaut.
export function parseUserListQuery(raw: { q?: string; page?: string; taille?: string; tri?: string; sens?: string }): UserListQuery {
  const size = Number(raw.taille)
  const page = Number(raw.page)
  return {
    q: (raw.q ?? "").trim().slice(0, 100),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : PAGE_SIZES[0],
    sort: (SORT_KEYS as readonly string[]).includes(raw.tri ?? "") ? (raw.tri as UserSort) : "user",
    dir: raw.sens === "desc" ? "desc" : "asc",
  }
}

function orderBy(sort: UserSort, dir: "asc" | "desc"): Prisma.UserOrderByWithRelationInput[] {
  switch (sort) {
    case "phone":
      return [{ phone: dir }, { id: "asc" }]
    case "status":
      return [{ status: dir }, { id: "asc" }]
    case "lastLogin":
      return [{ lastLoginAt: dir }, { id: "asc" }]
    default:
      return [{ username: dir }, { email: dir }, { id: "asc" }]
  }
}

export async function listUsers(query: UserListQuery) {
  const needle = query.q.toLowerCase()
  const roleCodes = needle
    ? ROLES.filter((role) => role.name.toLowerCase().includes(needle) || role.code.toLowerCase().includes(needle)).map(
        (role) => role.code,
      )
    : []

  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(query.q
      ? {
          OR: [
            { username: { contains: query.q } },
            { email: { contains: query.q } },
            { phone: { contains: query.q.replace(/[\s.\-()]/g, "") || query.q } },
            ...(roleCodes.length > 0 ? [{ roles: { some: { role: { code: { in: roleCodes } } } } }] : []),
          ],
        }
      : {}),
  }

  const total = await prisma.user.count({ where })
  const pages = Math.max(1, Math.ceil(total / query.size))
  // Une page hors limites (compte supprimé, lien ancien) retombe sur la dernière page.
  const page = Math.min(query.page, pages)

  const rows = await prisma.user.findMany({
    where,
    orderBy: orderBy(query.sort, query.dir),
    skip: (page - 1) * query.size,
    take: query.size,
    select: {
      id: true,
      email: true,
      username: true,
      phone: true,
      status: true,
      lastLoginAt: true,
      roles: { select: { role: { select: { code: true } } } },
    },
  })

  const users: UserListRow[] = rows.map((user) => ({
    id: user.id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    status: user.status,
    roles: user.roles.map((link) => link.role.code),
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
  }))

  return { users, total, pages, page }
}
