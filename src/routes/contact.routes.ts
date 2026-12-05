import { Router } from 'express'
import { contactRateLimit } from '../middleware/rateLimit.js'
import { validate } from '../middleware/validate.js'
import { contactSchema } from '../schemas/contact.js'
import * as contactService from '../services/contact.service.js'

export const contactRouter = Router()

contactRouter.post(
  '/',
  contactRateLimit,
  validate({ body: contactSchema }),
  async (req, res, next) => {
    try {
      const message = await contactService.createMessage(req.body)
      res.status(201).json(message)
    } catch (err) {
      next(err)
    }
  },
)
