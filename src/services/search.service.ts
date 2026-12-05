import { prisma } from '../lib/prisma.js'
import { toNumber } from '../lib/decimal.js'

export async function searchProducts(q: string, page: number, limit: number) {
  const where = {
    status: 'PUBLISHED' as const,
    OR: [
      { title: { contains: q, mode: 'insensitive' as const } },
      { description: { contains: q, mode: 'insensitive' as const } },
      { sku: { contains: q, mode: 'insensitive' as const } },
      { brand: { contains: q, mode: 'insensitive' as const } },
      { tags: { has: q } },
      { furnitureType: { contains: q, mode: 'insensitive' as const } },
    ],
  }

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ popularity: 'desc' }, { rating: 'desc' }],
      include: {
        category: { select: { slug: true, title: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      },
    }),
  ])

  return {
    items: items.map((p) => ({
      ...p,
      price: toNumber(p.price),
      salePrice: p.salePrice == null ? null : toNumber(p.salePrice),
    })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  }
}

export async function suggest(q: string, limit: number) {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { sku: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { popularity: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        price: true,
        salePrice: true,
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
      },
    }),
    prisma.category.findMany({
      where: {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
      select: { id: true, slug: true, title: true },
    }),
  ])

  return {
    products: products.map((p) => ({
      ...p,
      price: toNumber(p.price),
      salePrice: p.salePrice == null ? null : toNumber(p.salePrice),
    })),
    categories,
  }
}
