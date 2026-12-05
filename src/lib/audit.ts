import type { Prisma } from '@prisma/client'
import { prisma } from './prisma.js'

type AuditInput = {
  userId?: string | null
  action: string
  entity: string
  entityId?: string | null
  meta?: Prisma.InputJsonValue
}

export async function writeAuditLog(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      meta: input.meta,
    },
  })
}
