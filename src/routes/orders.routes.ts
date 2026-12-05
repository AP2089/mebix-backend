import { Router } from 'express'
import { attachSessionId, optionalAuth, requireAuth, requireStaff } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { createOrderSchema, orderListQuerySchema } from '../schemas/orders.js'
import { idParamSchema } from '../schemas/common.js'
import * as ordersService from '../services/orders.service.js'

export const ordersRouter = Router()

ordersRouter.post(
  '/',
  optionalAuth,
  attachSessionId,
  validate({ body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const order = await ordersService.createOrder(req.body, {
        userId: req.user?.sub,
        sessionId: req.sessionId,
      })
      res.status(201).json(order)
    } catch (err) {
      next(err)
    }
  },
)

ordersRouter.get(
  '/',
  requireAuth,
  requireStaff,
  validate({ query: orderListQuerySchema }),
  async (req, res, next) => {
    try {
      const result = await ordersService.listOrders(req.query as never)
      res.json(result)
    } catch (err) {
      next(err)
    }
  },
)

ordersRouter.get(
  '/:id',
  requireAuth,
  requireStaff,
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const order = await ordersService.getOrderById(req.params.id)
      res.json(order)
    } catch (err) {
      next(err)
    }
  },
)
