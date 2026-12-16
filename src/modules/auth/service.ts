import "server-only"

import { randomBytes, randomUUID } from "node:crypto"

import { Prisma } from "@prisma/client"

import { LOGIN_LOCK_MINUTES, LOGIN_LOCK_THRESHOLD } from "@/lib/auth/constants"
import { hashPassword, verifyPassword } from "@/lib/auth/password"
import {
  readRefreshToken,
  refreshExpiry,
  signAccessToken,
  signRefreshToken,
} from "@/lib/auth/tokens"
import { AppError } from "@/lib/errors"
import { logger } from "@/lib/logger"
import { prisma } from "@/lib/prisma"

import type { LoginInput, RegisterInput } from "./validations"

export type IssuedSession = {
  accessToken: string
  refreshToken: string
  user: { id: string; email: string | null }
}

type RequestMeta = {
  ip: string
  userAgent: string | null
}

export async function registerAccount(input: RegisterInput, meta: RequestMeta): Promise<IssuedSession> {
  const email = input.email.toLowerCase()
  const passwordHash = await hashPassword(input.password)
  const role = await prisma.role.findUnique({ where: { code: "CLIENT" } })
  if (!role) throw new AppError("Le rôle client n'est pas configuré.", 500)

  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          phone: input.phone ? input.phone : null,
          passwordHash,
        },
      })
      await tx.customer.create({
        data: {
          userId: created.id,
          code: `C-${randomBytes(4).toString("hex")}`,
          firstName: input.firstName,
          lastName: input.lastName,
          email,
          phone: input.phone ? input.phone : null,
        },
      })
      await tx.userRole.create({
        data: { userId: created.id, roleId: role.id },
      })
      return created
    })

    logger.info("account.registered", { userId: user.id })
    return issueSession(user.id, user.email, meta)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError("Un compte existe déjà avec cet email.", 409)
    }
    throw error
  }
}

export async function loginAccount(input: LoginInput, meta: RequestMeta): Promise<IssuedSession> {
  // Le journal des tentatives garde l'identifiant saisi (e-mail ou nom d'utilisateur).
  const email = input.identifier.toLowerCase()
  const user = await prisma.user.findUnique({ where: email.includes("@") ? { email } : { username: email } })
  const now = new Date()

  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    await prisma.loginAttempt.create({ data: { email, ip: meta.ip, success: false } })
    throw new AppError("Identifiants incorrects.", 401)
  }

  if (user.lockedUntil && user.lockedUntil > now) {
    throw new AppError("Compte temporairement bloqué. Réessayez plus tard.", 429)
  }

  const failedBefore = user.lockedUntil ? 0 : user.failedLoginCount
  const valid = await verifyPassword(user.passwordHash, input.password)
  if (!valid) {
    const failedLoginCount = failedBefore + 1
    const lockedUntil =
      failedLoginCount >= LOGIN_LOCK_THRESHOLD
        ? new Date(now.getTime() + LOGIN_LOCK_MINUTES * 60 * 1000)
        : null
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount, lockedUntil },
      }),
      prisma.loginAttempt.create({
        data: { userId: user.id, email, ip: meta.ip, success: false },
      }),
    ])
    throw new AppError("Identifiants incorrects.", 401)
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
    }),
    prisma.loginAttempt.create({
      data: { userId: user.id, email, ip: meta.ip, success: true },
    }),
  ])

  logger.info("account.login", { userId: user.id })
  return issueSession(user.id, user.email, meta)
}

export async function rotateSession(refreshToken: string, meta: RequestMeta): Promise<IssuedSession> {
  const payload = await readRefreshToken(refreshToken)
  if (!payload) throw new AppError("Session expirée.", 401)

  const stored = await prisma.refreshToken.findUnique({ where: { jti: payload.jti } })
  if (!stored || stored.userId !== payload.sub || stored.expiresAt <= new Date()) {
    throw new AppError("Session expirée.", 401)
  }

  if (stored.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { familyId: stored.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    logger.info("session.reuse", { userId: stored.userId })
    throw new AppError("Session révoquée.", 401)
  }

  const user = await prisma.user.findFirst({
    where: { id: stored.userId, deletedAt: null, status: "ACTIVE" },
    select: { id: true, email: true },
  })
  if (!user) throw new AppError("Session expirée.", 401)

  const next = await createRefreshRecord(user.id, stored.familyId, meta)
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date(), replacedByJti: next.jti },
  })

  return {
    accessToken: await signAccessToken(user.id),
    refreshToken: next.token,
    user,
  }
}

export async function revokeSession(refreshToken: string | undefined) {
  if (!refreshToken) return
  const payload = await readRefreshToken(refreshToken)
  if (!payload) return
  await prisma.refreshToken.updateMany({
    where: { familyId: payload.familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

async function issueSession(userId: string, email: string | null, meta: RequestMeta): Promise<IssuedSession> {
  const created = await createRefreshRecord(userId, randomUUID(), meta)
  return {
    accessToken: await signAccessToken(userId),
    refreshToken: created.token,
    user: { id: userId, email },
  }
}

async function createRefreshRecord(userId: string, familyId: string, meta: RequestMeta) {
  const jti = randomUUID()
  const token = await signRefreshToken({ userId, jti, familyId })
  await prisma.refreshToken.create({
    data: {
      userId,
      jti,
      familyId,
      expiresAt: refreshExpiry(),
      userAgent: meta.userAgent,
      ip: meta.ip,
    },
  })
  return { jti, token }
}
