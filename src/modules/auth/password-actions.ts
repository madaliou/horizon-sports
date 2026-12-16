"use server"

import { cookies } from "next/headers"

import { LOGIN_LOCK_MINUTES, LOGIN_LOCK_THRESHOLD, REFRESH_COOKIE } from "@/lib/auth/constants"
import { hashPassword, verifyPassword } from "@/lib/auth/password"
import { getAuthContext } from "@/lib/auth/session"
import { readRefreshToken } from "@/lib/auth/tokens"
import { logger } from "@/lib/logger"
import { prisma } from "@/lib/prisma"

export type PasswordError = "mismatch" | "short" | "wrong" | "same" | "locked" | "auth" | "generic"
export type PasswordState = { error: PasswordError } | { ok: true } | null

function text(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === "string" ? value : ""
}

// Changement de mot de passe par l'utilisateur connecté, sur son propre compte uniquement.
export async function changeOwnPassword(_state: PasswordState, formData: FormData): Promise<PasswordState> {
  const auth = await getAuthContext()
  if (!auth) return { error: "auth" }

  const current = text(formData, "current")
  const next = text(formData, "next")
  if (next !== text(formData, "confirm")) return { error: "mismatch" }
  if (next.length < 8 || next.length > 72) return { error: "short" }
  if (next === current) return { error: "same" }

  const user = await prisma.user.findFirst({
    where: { id: auth.id, deletedAt: null, status: "ACTIVE" },
    select: { id: true, passwordHash: true, failedLoginCount: true, lockedUntil: true },
  })
  if (!user) return { error: "auth" }

  const now = new Date()
  if (user.lockedUntil && user.lockedUntil > now) return { error: "locked" }

  const failedBefore = user.lockedUntil ? 0 : user.failedLoginCount
  // Même protection que la connexion : un mot de passe actuel faux compte comme un échec.
  if (!(await verifyPassword(user.passwordHash, current))) {
    const failedLoginCount = failedBefore + 1
    const lockedUntil =
      failedLoginCount >= LOGIN_LOCK_THRESHOLD ? new Date(now.getTime() + LOGIN_LOCK_MINUTES * 60 * 1000) : null
    await prisma.user.update({ where: { id: user.id }, data: { failedLoginCount, lockedUntil } })
    return { error: failedLoginCount >= LOGIN_LOCK_THRESHOLD ? "locked" : "wrong" }
  }

  try {
    const passwordHash = await hashPassword(next)
    // La session en cours est conservée ; toutes les autres sont fermées.
    const refresh = (await cookies()).get(REFRESH_COOKIE)?.value
    const keep = refresh ? (await readRefreshToken(refresh))?.familyId : undefined

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null, ...(keep ? { familyId: { not: keep } } : {}) },
        data: { revokedAt: now },
      }),
      prisma.auditLog.create({
        data: { actorId: user.id, action: "user.password.change", entityType: "User", entityId: user.id },
      }),
    ])
  } catch (error) {
    logger.exception("user.password.change.failed", error)
    return { error: "generic" }
  }

  logger.info("user.password.changed", { userId: user.id })
  return { ok: true }
}
