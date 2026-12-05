import { Router, type Request } from 'express'
import { attachSessionId, optionalAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { cartAddSchema, cartItemParamSchema, cartUpdateSchema } from '../schemas/cart.js'
import * as cartService from '../services/cart.service.js'

export const cartRouter = Router()

cartRouter.use(optionalAuth, attachSessionId)

function cartOpts(req: Request) {
  return { userId: req.user?.sub, sessionId: req.sessionId }
}

cartRouter.get('/', async (req, res, next) => {
  try {
    const cart = await cartService.getCart(cartOpts(req))
    res.json(cart)
  } catch (err) {
    next(err)
  }
})

cartRouter.post('/', validate({ body: cartAddSchema }), async (req, res, next) => {
  try {
    const cart = await cartService.addToCart(cartOpts(req), req.body)
    res.status(201).json(cart)
  } catch (err) {
    next(err)
  }
})

cartRouter.patch(
  '/:itemId',
  validate({ params: cartItemParamSchema, body: cartUpdateSchema }),
  async (req, res, next) => {
    try {
      const cart = await cartService.updateCartItem(cartOpts(req), req.params.itemId, req.body)
      res.json(cart)
    } catch (err) {
      next(err)
    }
  },
)

cartRouter.delete('/:itemId', validate({ params: cartItemParamSchema }), async (req, res, next) => {
  try {
    const cart = await cartService.removeCartItem(cartOpts(req), req.params.itemId)
    res.json(cart)
  } catch (err) {
    next(err)
  }
})

cartRouter.delete('/', async (req, res, next) => {
  try {
    const cart = await cartService.clearCart(cartOpts(req))
    res.json(cart)
  } catch (err) {
    next(err)
  }
})
