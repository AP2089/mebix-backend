import { prisma } from '../lib/prisma.js'
import { notFound } from '../lib/errors.js'
import type { CategoryCreateInput } from '../schemas/categories.js'
import { writeAuditLog } from '../lib/audit.js'

export async function listCategories() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: 'asc' },
    include: {
      children: {
        orderBy: { sortOrder: 'asc' },
        include: {
          _count: { select: { products: true } },
        },
      },
      _count: { select: { products: true } },
    },
  })
}

export async function getCategoryBySlug(slug: string) {
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      children: { orderBy: { sortOrder: 'asc' } },
      parent: true,
      _count: { select: { products: true } },
    },
  })
  if (!category) throw notFound('Category not found')
  return category
}

export async function createCategory(data: CategoryCreateInput, userId: string) {
  const category = await prisma.category.create({ data })
  await writeAuditLog({
    userId,
    action: 'CREATE',
    entity: 'Category',
    entityId: category.id,
    meta: { slug: category.slug },
  })
  return category
}

export async function updateCategory(
  id: string,
  data: Partial<CategoryCreateInput>,
  userId: string,
) {
  const category = await prisma.category.update({ where: { id }, data })
  await writeAuditLog({
    userId,
    action: 'UPDATE',
    entity: 'Category',
    entityId: category.id,
  })
  return category
}

export async function deleteCategory(id: string, userId: string) {
  await prisma.category.delete({ where: { id } })
  await writeAuditLog({
    userId,
    action: 'DELETE',
    entity: 'Category',
    entityId: id,
  })
  return { ok: true }
}
