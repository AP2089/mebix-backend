import { z } from 'zod'

export const cartAddSchema = z.object({
  productId: z.string().optional(),
  quantity: z.coerce.number().int().min(1).default(1),
  isCustom: z.boolean().optional(),
  constructorConfig: z.record(z.unknown()).optional(),
  title: z.string().optional(),
  unitPrice: z.coerce.number().positive().optional(),
  summary: z.string().optional(),
})

export const cartUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(1),
})

export const cartItemParamSchema = z.object({
  itemId: z.string().min(1),
})

export type CartAddInput = z.infer<typeof cartAddSchema>
export type CartUpdateInput = z.infer<typeof cartUpdateSchema>
