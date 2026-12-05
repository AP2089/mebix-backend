import { z } from 'zod'

export const loginSchema = z.object({
  // поле email в API = логин (username), не обязательно e-mail
  email: z.string().trim().min(2).max(128),
  password: z.string().min(4).max(128),
})

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RefreshInput = z.infer<typeof refreshSchema>
