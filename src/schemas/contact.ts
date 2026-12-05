import { z } from 'zod'

export const contactSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(40).optional(),
  message: z.string().min(5).max(2000),
})

export type ContactInput = z.infer<typeof contactSchema>
