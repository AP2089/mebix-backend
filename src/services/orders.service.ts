import type { OrderStatus, Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { badRequest, notFound } from '../lib/errors.js'
import { money, toNumber } from '../lib/decimal.js'
import { writeAuditLog } from '../lib/audit.js'
import { emitToStaff, RealtimeEvents } from '../realtime/io.js'
import type { CreateOrderInput } from '../schemas/orders.js'

function orderNumber() {
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const rand = Math.floor(Math.random() * 9000 + 1000)
  return `MBX-${stamp}-${rand}`
}

function serializeOrder<T extends { subtotal: unknown; total: unknown; items?: Array<{ unitPrice: unknown }> }>(
  order: T,
) {
  return {
    ...order,
    subtotal: toNumber(order.subtotal as never),
    total: toNumber(order.total as never),
    items: order.items?.map((i) => ({ ...i, unitPrice: toNumber(i.unitPrice as never) })),
  }
}

export async function createOrder(
  input: CreateOrderInput,
  opts: { userId?: string; sessionId?: string },
) {
  let lineItems = input.items

  if (!lineItems?.length) {
    if (!opts.userId && !opts.sessionId) {
      throw badRequest('Order items or cart session required')
    }
    const cart = await prisma.cart.findFirst({
      where: opts.userId ? { userId: opts.userId } : { sessionId: opts.sessionId! },
      include: { items: true },
    })
    if (!cart?.items.length) throw badRequest('Cart is empty')
    lineItems = cart.items.map((i) => ({
      productId: i.productId ?? undefined,
      title: i.title,
      quantity: i.quantity,
      unitPrice: toNumber(i.unitPrice),
      isCustom: i.isCustom,
      constructorConfig: (i.constructorConfig as Record<string, unknown>) ?? undefined,
      summary: i.summary ?? undefined,
    }))
  }

  const subtotal = lineItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0)

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        number: orderNumber(),
        userId: opts.userId,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        shippingAddress: input.shippingAddress,
        comment: input.comment,
        subtotal: money(subtotal),
        total: money(subtotal),
        items: {
          create: lineItems!.map((i) => ({
            productId: i.productId,
            title: i.title,
            quantity: i.quantity,
            unitPrice: money(i.unitPrice),
            isCustom: i.isCustom ?? false,
            constructorConfig: i.constructorConfig as Prisma.InputJsonValue | undefined,
            summary: i.summary,
          })),
        },
      },
      include: { items: true },
    })

    if (input.clearCart !== false && (opts.userId || opts.sessionId)) {
      const cart = await tx.cart.findFirst({
        where: opts.userId ? { userId: opts.userId } : { sessionId: opts.sessionId! },
      })
      if (cart) await tx.cartItem.deleteMany({ where: { cartId: cart.id } })
    }

    for (const item of lineItems!) {
      if (item.productId && !item.isCustom) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            popularity: { increment: item.quantity },
          },
        })
      }
    }

    return created
  })

  const serialized = serializeOrder(order)
  emitToStaff(RealtimeEvents.ORDER_CREATED, serialized)
  return serialized
}

export async function listOrders(query: {
  status?: OrderStatus
  page: number
  limit: number
  q?: string
}) {
  const where: Prisma.OrderWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { number: { contains: query.q, mode: 'insensitive' } },
            { customerName: { contains: query.q, mode: 'insensitive' } },
            { customerEmail: { contains: query.q, mode: 'insensitive' } },
            { customerPhone: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  }

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: { items: true },
    }),
  ])

  return {
    items: items.map(serializeOrder),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.ceil(total / query.limit) || 1,
  }
}

export async function getOrderById(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  })
  if (!order) throw notFound('Order not found')
  return serializeOrder(order)
}

export async function updateOrderStatus(id: string, status: OrderStatus, userId: string) {
  const order = await prisma.order.update({
    where: { id },
    data: { status },
    include: { items: true },
  })
  await writeAuditLog({
    userId,
    action: 'STATUS_UPDATE',
    entity: 'Order',
    entityId: order.id,
    meta: { status },
  })
  const serialized = serializeOrder(order)
  emitToStaff(RealtimeEvents.ORDER_UPDATED, serialized)
  return serialized
}
