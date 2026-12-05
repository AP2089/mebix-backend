import { z } from 'zod'

export const constructorQuoteSchema = z.object({
  typeSlug: z.string().min(1),
  widthMm: z.coerce.number().int().positive(),
  heightMm: z.coerce.number().int().positive(),
  depthMm: z.coerce.number().int().positive(),
  options: z.record(z.string()).default({}),
})

export const constructorConfigSchema = constructorQuoteSchema.extend({
  summary: z.string().optional(),
})

export const constructorOptionSchema = z.object({
  typeId: z.string().min(1),
  groupKey: z.string().min(1),
  groupTitle: z.string().min(1),
  key: z.string().min(1),
  title: z.string().min(1),
  priceDelta: z.coerce.number().default(0),
  swatch: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().default(0),
  isDefault: z.boolean().optional(),
})

export const constructorOptionUpdateSchema = constructorOptionSchema.partial().omit({ typeId: true })

export type ConstructorQuoteInput = z.infer<typeof constructorQuoteSchema>
export type ConstructorConfigInput = z.infer<typeof constructorConfigSchema>
