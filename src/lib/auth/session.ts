import "server-only"

import { cookies } from "next/headers"
import { forbidden, redirect } from "next/navigation"

import { prisma } from "@/lib/prisma"

import { ROLE_PERMISSIONS } from "@/modules/auth/permissions"

import { ACCESS_COOKIE } from "./constants"
import { readAccessToken } from "./tokens"

const CLIENT_PERMISSIONS = new Set<string>(ROLE_PERMISSIONS.CLIENT)

export type AuthContext = {
  id: string
  email: string | null
  roles: string[]
  permissions: Set<string>
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value
  if (!token) return null

  const payload = await readAccessToken(token)
  if (!payload) return null

  const user = await prisma.user.findFirst({
    where: { id: payload.sub, deletedAt: null, status: "ACTIVE" },
    select: {
      id: true,
      email: true,
      roles: {
        select: {
          role: {
            select: {
              code: true,
              permissions: { select: { permission: { select: { code: true } } } },
            },
          },
        },
      },
    },
  })

  if (!user) return null

  const permissions = new Set<string>()
  const roles: string[] = []
  for (const link of user.roles) {
    roles.push(link.role.code)
    for (const grant of link.role.permissions) {
      permissions.add(grant.permission.code)
    }
  }

  return { id: user.id, email: user.email, roles, permissions }
}

export function isStaff(auth: AuthContext) {
  if (auth.roles.some((role) => role !== "CLIENT")) return true
  for (const permission of auth.permissions) {
    if (!CLIENT_PERMISSIONS.has(permission)) return true
  }
  return false
}

export async function requireStaff(): Promise<AuthContext> {
  const auth = await requirePageUser()
  if (!isStaff(auth)) forbidden()
  return auth
}

async function requirePageUser(): Promise<AuthContext> {
  const auth = await getAuthContext()
  if (!auth) redirect("/connexion")
  return auth
}

export async function requirePagePermission(code: string): Promise<AuthContext> {
  const auth = await requirePageUser()
  if (!auth.permissions.has(code)) forbidden()
  return auth
}
