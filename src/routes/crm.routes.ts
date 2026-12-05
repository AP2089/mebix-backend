import { Router } from 'express'
import { requireAuth, requireStaff, requireStaffWrite } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParamSchema } from '../schemas/common.js'
import { auditQuerySchema, dashboardQuerySchema, exportQuerySchema } from '../schemas/crm.js'
import { orderListQuerySchema, orderStatusSchema } from '../schemas/orders.js'
import * as crmService from '../services/crm.service.js'
import * as ordersService from '../services/orders.service.js'

export const crmRouter = Router()

crmRouter.use(requireAuth, requireStaff)

crmRouter.get('/dashboard', validate({ query: dashboardQuerySchema }), async (req, res, next) => {
  try {
    const { days } = req.query as unknown as { days: number }
    const data = await crmService.getDashboard(days)
    res.json(data)
  } catch (err) {
    next(err)
  }
})

crmRouter.get(
  '/orders/export/csv',
  validate({ query: exportQuerySchema }),
  async (req, res, next) => {
    try {
      const csv = await crmService.exportOrdersCsv(req.query as never)
      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"')
      res.send(csv)
    } catch (err) {
      next(err)
    }
  },
)

crmRouter.get('/orders', validate({ query: orderListQuerySchema }), async (req, res, next) => {
  try {
    const result = await ordersService.listOrders(req.query as never)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

crmRouter.get('/orders/:id', validate({ params: idParamSchema }), async (req, res, next) => {
  try {
    const order = await ordersService.getOrderById(req.params.id)
    res.json(order)
  } catch (err) {
    next(err)
  }
})

crmRouter.patch(
  '/orders/:id/status',
  requireStaffWrite,
  validate({ params: idParamSchema, body: orderStatusSchema }),
  async (req, res, next) => {
    try {
      const order = await ordersService.updateOrderStatus(
        req.params.id,
        req.body.status,
        req.user!.sub,
      )
      res.json(order)
    } catch (err) {
      next(err)
    }
  },
)

crmRouter.get('/audit', validate({ query: auditQuerySchema }), async (req, res, next) => {
  try {
    const result = await crmService.listAudit(req.query as never)
    res.json(result)
  } catch (err) {
    next(err)
  }
})
