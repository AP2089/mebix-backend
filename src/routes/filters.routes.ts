import { Router } from 'express'
import * as filtersService from '../services/filters.service.js'

export const filtersRouter = Router()

filtersRouter.get('/', async (_req, res, next) => {
  try {
    const data = await filtersService.getFilters()
    res.json(data)
  } catch (err) {
    next(err)
  }
})
