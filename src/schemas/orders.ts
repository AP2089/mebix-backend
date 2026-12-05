import { z } from 'zod'

export const createOrderSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(5),
  shippingAddress: z.string().optional(),
  comment: z.string().max(2000).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        title: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
        unitPrice: z.coerce.number().positive(),
        isCustom: z.boolean().optional(),
        constructorConfig: z.record(z.unknown()).optional(),
        summary: z.string().optional(),
      }),
    )
    .min(1)
    .optional(),
  clearCart: z.boolean().optional(),
})

export const orderStatusSchema = z.object({
  status: z.enum(['NEW', 'CONFIRMED', 'IN_PRODUCTION', 'SHIPPED', 'COMPLETED', 'CANCELLED']),
})

export const orderListQuerySchema = z.object({
  status: z
    .enum(['NEW', 'CONFIRMED', 'IN_PRODUCTION', 'SHIPPED', 'COMPLETED', 'CANCELLED'])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().optional(),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>
