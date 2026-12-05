import { Router } from 'express'
import { validate } from '../middleware/validate.js'
import { searchQuerySchema, suggestQuerySchema } from '../schemas/search.js'
import * as searchService from '../services/search.service.js'

export const searchRouter = Router()

searchRouter.get('/', validate({ query: searchQuerySchema }), async (req, res, next) => {
  try {
    const { q, page, limit } = req.query as unknown as { q: string; page: number; limit: number }
    const result = await searchService.searchProducts(q, page, limit)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

searchRouter.get('/suggest', validate({ query: suggestQuerySchema }), async (req, res, next) => {
  try {
    const { q, limit } = req.query as unknown as { q: string; limit: number }
    const result = await searchService.suggest(q, limit)
    res.json(result)
  } catch (err) {
    next(err)
  }
})
