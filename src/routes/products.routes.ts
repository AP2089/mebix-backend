import { Router } from 'express'
import { validate } from '../middleware/validate.js'
import { slugParamSchema } from '../schemas/common.js'
import { productListQuerySchema } from '../schemas/products.js'
import * as productsService from '../services/products.service.js'

export const productsRouter = Router()

productsRouter.get('/', validate({ query: productListQuerySchema }), async (req, res, next) => {
  try {
    const result = await productsService.listProducts(req.query as never)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

productsRouter.get('/:slug', validate({ params: slugParamSchema }), async (req, res, next) => {
  try {
    const product = await productsService.getProductBySlug(req.params.slug)
    res.json(product)
  } catch (err) {
    next(err)
  }
})
