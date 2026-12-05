import { Router } from 'express'
import { authRateLimit } from '../middleware/rateLimit.js'
import { validate } from '../middleware/validate.js'
import { requireAuth } from '../middleware/auth.js'
import { loginSchema, refreshSchema } from '../schemas/auth.js'
import * as authService from '../services/auth.service.js'

export const authRouter = Router()

authRouter.post('/login', authRateLimit, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const result = await authService.login(req.body)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

authRouter.post('/refresh', authRateLimit, validate({ body: refreshSchema }), async (req, res, next) => {
  try {
    const result = await authService.refresh(req.body.refreshToken)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

authRouter.post('/logout', validate({ body: refreshSchema.partial() }), async (req, res, next) => {
  try {
    const result = await authService.logout(req.body.refreshToken)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await authService.me(req.user!.sub)
    res.json(user)
  } catch (err) {
    next(err)
  }
})
