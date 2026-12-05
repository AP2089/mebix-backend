import { Router } from 'express'
import { validate } from '../middleware/validate.js'
import { slugParamSchema } from '../schemas/common.js'
import { constructorConfigSchema, constructorQuoteSchema } from '../schemas/constructor.js'
import * as constructorService from '../services/constructor.service.js'

export const constructorRouter = Router()

constructorRouter.get('/types', async (_req, res, next) => {
  try {
    const items = await constructorService.listConstructorTypes()
    res.json({ items })
  } catch (err) {
    next(err)
  }
})

constructorRouter.get(
  '/types/:slug',
  validate({ params: slugParamSchema }),
  async (req, res, next) => {
    try {
      const type = await constructorService.getConstructorType(req.params.slug)
      res.json(type)
    } catch (err) {
      next(err)
    }
  },
)

constructorRouter.post(
  '/quote',
  validate({ body: constructorQuoteSchema }),
  async (req, res, next) => {
    try {
      const result = await constructorService.quote(req.body)
      res.json(result)
    } catch (err) {
      next(err)
    }
  },
)

constructorRouter.post(
  '/configs',
  validate({ body: constructorConfigSchema }),
  async (req, res, next) => {
    try {
      const config = await constructorService.saveConfig(req.body)
      res.status(201).json(config)
    } catch (err) {
      next(err)
    }
  },
)
