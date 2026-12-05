import type { Prisma, ProductStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { notFound } from '../lib/errors.js'
import { toNumber } from '../lib/decimal.js'
import { writeAuditLog } from '../lib/audit.js'
import type { ProductCreateInput, ProductListQuery, ProductUpdateInput } from '../schemas/products.js'

const productInclude = {
  category: { select: { id: true, slug: true, title: true } },
  images: { orderBy: { sortOrder: 'asc' as const } },
  attributes: {
    include: {
      attribute: true,
      attributeValue: true,
    },
  },
} satisfies Prisma.ProductInclude

function serializeProduct<T extends { price: unknown; salePrice: unknown | null }>(p: T) {
  return {
    ...p,
    price: toNumber(p.price as never),
    salePrice: p.salePrice == null ? null : toNumber(p.salePrice as never),
  }
}

function buildWhere(query: ProductListQuery, staff = false): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = []

  if (!staff) and.push({ status: 'PUBLISHED' })

  if (query.category?.length) {
    and.push({
      OR: [
        { category: { slug: { in: query.category } } },
        { categoryId: { in: query.category } },
      ],
    })
  }
  if (query.type?.length) and.push({ furnitureType: { in: query.type } })
  if (query.material?.length) and.push({ material: { in: query.material } })
  if (query.color?.length) and.push({ color: { in: query.color } })
  if (query.style?.length) and.push({ style: { in: query.style } })
  if (query.room?.length) and.push({ room: { in: query.room } })
  if (query.brand?.length) and.push({ brand: { in: query.brand } })

  if (query.priceMin != null || query.priceMax != null) {
    and.push({
      price: {
        ...(query.priceMin != null ? { gte: query.priceMin } : {}),
        ...(query.priceMax != null ? { lte: query.priceMax } : {}),
      },
    })
  }

  if (query.widthMin != null || query.widthMax != null) {
    and.push({
      widthMm: {
        ...(query.widthMin != null ? { gte: query.widthMin } : {}),
        ...(query.widthMax != null ? { lte: query.widthMax } : {}),
      },
    })
  }
  if (query.heightMin != null || query.heightMax != null) {
    and.push({
      heightMm: {
        ...(query.heightMin != null ? { gte: query.heightMin } : {}),
        ...(query.heightMax != null ? { lte: query.heightMax } : {}),
      },
    })
  }
  if (query.depthMin != null || query.depthMax != null) {
    and.push({
      depthMm: {
        ...(query.depthMin != null ? { gte: query.depthMin } : {}),
        ...(query.depthMax != null ? { lte: query.depthMax } : {}),
      },
    })
  }

  if (query.inStock === true) and.push({ stock: { gt: 0 } })
  if (query.inStock === false) and.push({ stock: { lte: 0 } })
  if (query.isNew === true) and.push({ isNew: true })
  if (query.isSale === true) and.push({ isSale: true })

  if (query.features?.length) {
    and.push({ features: { hasEvery: query.features } })
  }

  if (query.q) {
    and.push({
      OR: [
        { title: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
        { sku: { contains: query.q, mode: 'insensitive' } },
        { tags: { has: query.q } },
      ],
    })
  }

  return and.length ? { AND: and } : {}
}

function buildOrderBy(sort: ProductListQuery['sort']): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case 'price_asc':
      return { price: 'asc' }
    case 'price_desc':
      return { price: 'desc' }
    case 'newest':
      return { createdAt: 'desc' }
    case 'rating':
      return { rating: 'desc' }
    case 'popular':
    default:
      return { popularity: 'desc' }
  }
}

export async function listProducts(query: ProductListQuery, staff = false) {
  const where = buildWhere(query, staff)
  const skip = (query.page - 1) * query.limit

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: buildOrderBy(query.sort),
      skip,
      take: query.limit,
      include: productInclude,
    }),
  ])

  return {
    items: items.map(serializeProduct),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.ceil(total / query.limit) || 1,
  }
}

export async function getProductBySlug(slug: string, staff = false) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: productInclude,
  })
  if (!product) throw notFound('Product not found')
  if (!staff && product.status !== 'PUBLISHED') throw notFound('Product not found')
  return serializeProduct(product)
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: productInclude,
  })
  if (!product) throw notFound('Product not found')
  return serializeProduct(product)
}

export async function createProduct(data: ProductCreateInput, userId: string) {
  const { images, ...rest } = data
  const product = await prisma.product.create({
    data: {
      ...rest,
      images: images?.length
        ? { create: images.map((img, i) => ({ ...img, sortOrder: img.sortOrder ?? i })) }
        : undefined,
    },
    include: productInclude,
  })
  await writeAuditLog({
    userId,
    action: 'CREATE',
    entity: 'Product',
    entityId: product.id,
    meta: { slug: product.slug },
  })
  return serializeProduct(product)
}

export async function updateProduct(id: string, data: ProductUpdateInput, userId: string) {
  const { images, ...rest } = data
  const product = await prisma.$transaction(async (tx) => {
    if (images) {
      await tx.productImage.deleteMany({ where: { productId: id } })
    }
    return tx.product.update({
      where: { id },
      data: {
        ...rest,
        images: images
          ? { create: images.map((img, i) => ({ ...img, sortOrder: img.sortOrder ?? i })) }
          : undefined,
      },
      include: productInclude,
    })
  })
  await writeAuditLog({
    userId,
    action: 'UPDATE',
    entity: 'Product',
    entityId: product.id,
  })
  return serializeProduct(product)
}

export async function deleteProduct(id: string, userId: string) {
  await prisma.product.update({
    where: { id },
    data: { status: 'ARCHIVED' as ProductStatus },
  })
  await writeAuditLog({
    userId,
    action: 'ARCHIVE',
    entity: 'Product',
    entityId: id,
  })
  return { ok: true }
}
