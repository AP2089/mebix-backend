import { prisma } from '../lib/prisma.js'

export async function getFilters() {
  const filters = await prisma.filterDefinition.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      attribute: {
        include: {
          values: { orderBy: { sortOrder: 'asc' } },
        },
      },
    },
  })

  const facets = await Promise.all([
    prisma.product.groupBy({
      by: ['furnitureType'],
      where: { status: 'PUBLISHED', furnitureType: { not: null } },
      _count: true,
    }),
    prisma.product.groupBy({
      by: ['material'],
      where: { status: 'PUBLISHED', material: { not: null } },
      _count: true,
    }),
    prisma.product.groupBy({
      by: ['color'],
      where: { status: 'PUBLISHED', color: { not: null } },
      _count: true,
    }),
    prisma.product.groupBy({
      by: ['style'],
      where: { status: 'PUBLISHED', style: { not: null } },
      _count: true,
    }),
    prisma.product.groupBy({
      by: ['room'],
      where: { status: 'PUBLISHED', room: { not: null } },
      _count: true,
    }),
    prisma.product.groupBy({
      by: ['brand'],
      where: { status: 'PUBLISHED', brand: { not: null } },
      _count: true,
    }),
    prisma.product.aggregate({
      where: { status: 'PUBLISHED' },
      _min: { price: true },
      _max: { price: true },
    }),
  ])

  const [types, materials, colors, styles, rooms, brands, priceAgg] = facets

  return {
    definitions: filters.map((f) => ({
      id: f.id,
      key: f.key,
      title: f.title,
      uiType: f.uiType,
      sortOrder: f.sortOrder,
      min: f.min,
      max: f.max,
      step: f.step,
      values:
        f.attribute?.values.map((v) => ({
          id: v.id,
          value: v.value,
          slug: v.slug,
          sortOrder: v.sortOrder,
        })) ?? [],
    })),
    facets: {
      type: types
        .filter((t) => t.furnitureType)
        .map((t) => ({ value: t.furnitureType!, count: t._count })),
      material: materials
        .filter((t) => t.material)
        .map((t) => ({ value: t.material!, count: t._count })),
      color: colors.filter((t) => t.color).map((t) => ({ value: t.color!, count: t._count })),
      style: styles.filter((t) => t.style).map((t) => ({ value: t.style!, count: t._count })),
      room: rooms.filter((t) => t.room).map((t) => ({ value: t.room!, count: t._count })),
      brand: brands.filter((t) => t.brand).map((t) => ({ value: t.brand!, count: t._count })),
      price: {
        min: priceAgg._min.price ? Number(priceAgg._min.price) : 0,
        max: priceAgg._max.price ? Number(priceAgg._max.price) : 0,
      },
    },
  }
}
