import { prisma } from "@/lib/prisma"

export function auditWrite(actorId: string, action: string, entityType: string, entityId: string) {
  return prisma.auditLog.create({
    data: { actorId, action, entityType, entityId },
  })
}
