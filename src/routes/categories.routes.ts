import { Router } from 'express'
import { validate } from '../middleware/validate.js'
import { slugParamSchema } from '../schemas/common.js'
import * as categoriesService from '../services/categories.service.js'

export const categoriesRouter = Router()

categoriesRouter.get('/', async (_req, res, next) => {
  try {
    const items = await categoriesService.listCategories()
    res.json({ items })
  } catch (err) {
    next(err)
  }
})

categoriesRouter.get('/:slug', validate({ params: slugParamSchema }), async (req, res, next) => {
  try {
    const category = await categoriesService.getCategoryBySlug(req.params.slug)
    res.json(category)
  } catch (err) {
    next(err)
  }
})
