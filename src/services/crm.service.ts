import type { OrderStatus, Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { toNumber } from '../lib/decimal.js'

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export async function getDashboard(days: number) {
  const since = startOfDay(new Date(Date.now() - (days - 1) * 86_400_000))

  const [orders, messagesUnread, productsPublished, revenueAgg, statusGroups] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, total: true, status: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.contactMessage.count({ where: { isRead: false } }),
    prisma.product.count({ where: { status: 'PUBLISHED' } }),
    prisma.order.aggregate({
      where: {
        createdAt: { gte: since },
        status: { not: 'CANCELLED' },
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.groupBy({
      by: ['status'],
      _count: true,
    }),
  ])

  const seriesMap = new Map<string, { orders: number; revenue: number }>()
  for (let i = 0; i < days; i++) {
    const d = new Date(since.getTime() + i * 86_400_000)
    const key = d.toISOString().slice(0, 10)
    seriesMap.set(key, { orders: 0, revenue: 0 })
  }

  for (const o of orders) {
    if (o.status === 'CANCELLED') continue
    const key = o.createdAt.toISOString().slice(0, 10)
    const bucket = seriesMap.get(key)
    if (bucket) {
      bucket.orders += 1
      bucket.revenue += toNumber(o.total)
    }
  }

  const series = [...seriesMap.entries()].map(([date, v]) => ({
    date,
    orders: v.orders,
    revenue: Math.round(v.revenue),
  }))

  return {
    kpi: {
      ordersCount: revenueAgg._count,
      revenue: Math.round(toNumber(revenueAgg._sum.total)),
      avgOrderValue:
        revenueAgg._count > 0
          ? Math.round(toNumber(revenueAgg._sum.total) / revenueAgg._count)
          : 0,
      unreadMessages: messagesUnread,
      publishedProducts: productsPublished,
    },
    statusBreakdown: statusGroups.map((g) => ({ status: g.status, count: g._count })),
    series,
  }
}

export async function listAudit(query: { page: number; limit: number; entity?: string }) {
  const where = query.entity ? { entity: query.entity } : {}
  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
    }),
  ])
  return { items, page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) || 1 }
}

export async function exportOrdersCsv(query: {
  from?: string
  to?: string
  status?: OrderStatus
}) {
  const where: Prisma.OrderWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: new Date(query.from) } : {}),
            ...(query.to ? { lte: new Date(query.to) } : {}),
          },
        }
      : {}),
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  })

  const header = [
    'number',
    'status',
    'customerName',
    'customerEmail',
    'customerPhone',
    'subtotal',
    'total',
    'itemsCount',
    'createdAt',
  ]

  const rows = orders.map((o) =>
    [
      o.number,
      o.status,
      csvEscape(o.customerName),
      csvEscape(o.customerEmail),
      csvEscape(o.customerPhone),
      toNumber(o.subtotal),
      toNumber(o.total),
      o.items.length,
      o.createdAt.toISOString(),
    ].join(','),
  )

  return [header.join(','), ...rows].join('\n')
}

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}
