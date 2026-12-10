import "server-only"

import { ROLES } from "@/modules/auth/permissions"
import { prisma } from "@/lib/prisma"

import type { AccountIdentity } from "./display"

const ROLE_ORDER = new Map(ROLES.map((role, index) => [role.code, index]))

export async function getAccountIdentity(userId: string): Promise<AccountIdentity> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      email: true,
      username: true,
      employee: { select: { firstName: true, lastName: true, jobTitle: true } },
      customer: { select: { firstName: true, lastName: true } },
      roles: { select: { role: { select: { code: true, name: true } } } },
    },
  })

  // Un compte peut n'avoir qu'un nom d'utilisateur : il sert alors d'identifiant affiché.
  const login = user.username ?? user.email ?? "compte"
  const person = user.employee ?? user.customer
  const firstName = person?.firstName.trim() || titleFromEmail(login)
  const lastName = person?.lastName.trim() || ""
  const primary = [...user.roles].sort(
    (left, right) => rank(left.role.code) - rank(right.role.code),
  )[0]

  return {
    firstName,
    lastName,
    email: user.email ?? login,
    roleLabel: user.employee?.jobTitle.trim() || primary?.role.name || "Compte",
    initials: initials(firstName, lastName, login),
  }
}

function rank(code: string) {
  return ROLE_ORDER.get(code as (typeof ROLES)[number]["code"]) ?? ROLE_ORDER.size
}

function titleFromEmail(email: string) {
  const word = (email.split("@")[0] ?? "Compte").split(/[._-]/)[0] || "Compte"
  return word.charAt(0).toLocaleUpperCase("fr-FR") + word.slice(1)
}

function initials(firstName: string, lastName: string, email: string) {
  const letters = `${firstName.charAt(0)}${lastName.charAt(0)}`.toLocaleUpperCase("fr-FR")
  if (letters.trim()) return letters
  return email.slice(0, 2).toLocaleUpperCase("fr-FR")
}
