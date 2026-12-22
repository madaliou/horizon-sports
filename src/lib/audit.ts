import type { Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"

const ACTOR_SELECT = {
  username: true,
  email: true,
  employee: { select: { firstName: true, lastName: true } },
} as const

export type AuditActor = {
  username: string | null
  email: string | null
  employee: { firstName: string; lastName: string } | null
}

/** `actorId` vide : action du site lui-même (ex. paiement en ligne confirmé). */
export function auditWrite(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Prisma.InputJsonValue,
) {
  return prisma.auditLog.create({
    data: { actorId, action, entityType, entityId, ...(metadata !== undefined ? { metadata } : {}) },
  })
}

export function actorLabel(actor: AuditActor | null | undefined) {
  if (!actor) return null
  const first = actor.employee?.firstName.trim() ?? ""
  const last = actor.employee?.lastName.trim() ?? ""
  if (first && last) return `${first} ${last}`
  if (first) return first
  return actor.username ?? actor.email
}

export { ACTOR_SELECT }
