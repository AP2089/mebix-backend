import { z } from 'zod'
import { csvToArray } from './common.js'

export const productListQuerySchema = z.object({
  category: z.preprocess(csvToArray, z.array(z.string()).optional()),
  type: z.preprocess(csvToArray, z.array(z.string()).optional()),
  material: z.preprocess(csvToArray, z.array(z.string()).optional()),
  color: z.preprocess(csvToArray, z.array(z.string()).optional()),
  style: z.preprocess(csvToArray, z.array(z.string()).optional()),
  room: z.preprocess(csvToArray, z.array(z.string()).optional()),
  brand: z.preprocess(csvToArray, z.array(z.string()).optional()),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  widthMin: z.coerce.number().int().optional(),
  widthMax: z.coerce.number().int().optional(),
  heightMin: z.coerce.number().int().optional(),
  heightMax: z.coerce.number().int().optional(),
  depthMin: z.coerce.number().int().optional(),
  depthMax: z.coerce.number().int().optional(),
  inStock: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  isNew: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  isSale: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  features: z.preprocess(csvToArray, z.array(z.string()).optional()),
  sort: z
    .enum(['price_asc', 'price_desc', 'newest', 'popular', 'rating'])
    .default('popular'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().optional(),
})

export type ProductListQuery = z.infer<typeof productListQuerySchema>

export const productCreateSchema = z.object({
  slug: z.string().min(1),
  sku: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  price: z.coerce.number().positive(),
  salePrice: z.coerce.number().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  isNew: z.boolean().optional(),
  isSale: z.boolean().optional(),
  widthMm: z.coerce.number().int().nullable().optional(),
  heightMm: z.coerce.number().int().nullable().optional(),
  depthMm: z.coerce.number().int().nullable().optional(),
  leadTimeDays: z.coerce.number().int().nullable().optional(),
  brand: z.string().nullable().optional(),
  collection: z.string().nullable().optional(),
  room: z.string().nullable().optional(),
  style: z.string().nullable().optional(),
  material: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  furnitureType: z.string().nullable().optional(),
  features: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  categoryId: z.string().min(1),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        alt: z.string().optional(),
        sortOrder: z.number().int().optional(),
      }),
    )
    .optional(),
})

export const productUpdateSchema = productCreateSchema.partial()

export type ProductCreateInput = z.infer<typeof productCreateSchema>
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>
