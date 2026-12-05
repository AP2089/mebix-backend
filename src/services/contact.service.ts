import { prisma } from '../lib/prisma.js'
import { notFound } from '../lib/errors.js'
import { writeAuditLog } from '../lib/audit.js'
import { emitToStaff, RealtimeEvents } from '../realtime/io.js'
import type { ContactInput } from '../schemas/contact.js'

export async function createMessage(input: ContactInput) {
  const message = await prisma.contactMessage.create({ data: input })
  emitToStaff(RealtimeEvents.MESSAGE_CREATED, message)
  return message
}

export async function listMessages(page: number, limit: number) {
  const [total, items] = await Promise.all([
    prisma.contactMessage.count(),
    prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
}

export async function markMessageRead(id: string, userId: string) {
  const msg = await prisma.contactMessage.update({
    where: { id },
    data: { isRead: true },
  })
  await writeAuditLog({
    userId,
    action: 'MARK_READ',
    entity: 'ContactMessage',
    entityId: id,
  })
  emitToStaff(RealtimeEvents.MESSAGE_UPDATED, msg)
  return msg
}

export async function deleteMessage(id: string, userId: string) {
  await prisma.contactMessage.delete({ where: { id } })
  await writeAuditLog({
    userId,
    action: 'DELETE',
    entity: 'ContactMessage',
    entityId: id,
  })
  emitToStaff(RealtimeEvents.MESSAGE_DELETED, { id })
  return { ok: true }
}

export async function getMessage(id: string) {
  const msg = await prisma.contactMessage.findUnique({ where: { id } })
  if (!msg) throw notFound('Message not found')
  return msg
}
