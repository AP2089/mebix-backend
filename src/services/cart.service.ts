import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { badRequest, notFound } from '../lib/errors.js'
import { money, toNumber } from '../lib/decimal.js'
import type { CartAddInput, CartUpdateInput } from '../schemas/cart.js'

function serializeCart(cart: {
  id: string
  sessionId: string | null
  userId: string | null
  items: Array<{
    id: string
    productId: string | null
    quantity: number
    unitPrice: unknown
    title: string
    isCustom: boolean
    constructorConfig: unknown
    summary: string | null
    product: unknown
  }>
}) {
  const items = cart.items.map((item) => ({
    ...item,
    unitPrice: toNumber(item.unitPrice as never),
    lineTotal: toNumber(item.unitPrice as never) * item.quantity,
  }))
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
  return { ...cart, items, subtotal, itemCount: items.reduce((s, i) => s + i.quantity, 0) }
}

async function findOrCreateCart(opts: { userId?: string; sessionId?: string }) {
  if (!opts.userId && !opts.sessionId) {
    throw badRequest('X-Session-Id header or authentication required')
  }

  if (opts.userId) {
    let cart = await prisma.cart.findFirst({
      where: { userId: opts.userId },
      include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
    })
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: opts.userId, sessionId: opts.sessionId },
        include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
      })
    }
    return cart
  }

  let cart = await prisma.cart.findUnique({
    where: { sessionId: opts.sessionId! },
    include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
  })
  if (!cart) {
    cart = await prisma.cart.create({
      data: { sessionId: opts.sessionId! },
      include: { items: { include: { product: { include: { images: { take: 1 } } } } } },
    })
  }
  return cart
}

export async function getCart(opts: { userId?: string; sessionId?: string }) {
  const cart = await findOrCreateCart(opts)
  return serializeCart(cart)
}

export async function addToCart(
  opts: { userId?: string; sessionId?: string },
  input: CartAddInput,
) {
  const cart = await findOrCreateCart(opts)

  if (input.isCustom) {
    if (!input.title || input.unitPrice == null) {
      throw badRequest('Custom cart item requires title and unitPrice')
    }
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        quantity: input.quantity,
        unitPrice: money(input.unitPrice),
        title: input.title,
        isCustom: true,
        constructorConfig: (input.constructorConfig as Prisma.InputJsonValue) ?? undefined,
        summary: input.summary,
      },
    })
  } else {
    if (!input.productId) throw badRequest('productId is required')
    const product = await prisma.product.findUnique({ where: { id: input.productId } })
    if (!product || product.status !== 'PUBLISHED') throw notFound('Product not found')

    const existing = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId: product.id, isCustom: false },
    })

    const unitPrice = product.salePrice ?? product.price
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + input.quantity },
      })
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          quantity: input.quantity,
          unitPrice,
          title: product.title,
          isCustom: false,
        },
      })
    }
  }

  return getCart(opts)
}

export async function updateCartItem(
  opts: { userId?: string; sessionId?: string },
  itemId: string,
  input: CartUpdateInput,
) {
  const cart = await findOrCreateCart(opts)
  const item = await prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id } })
  if (!item) throw notFound('Cart item not found')

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity: input.quantity },
  })
  return getCart(opts)
}

export async function removeCartItem(
  opts: { userId?: string; sessionId?: string },
  itemId: string,
) {
  const cart = await findOrCreateCart(opts)
  const item = await prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id } })
  if (!item) throw notFound('Cart item not found')

  await prisma.cartItem.delete({ where: { id: itemId } })
  return getCart(opts)
}

export async function clearCart(opts: { userId?: string; sessionId?: string }) {
  const cart = await findOrCreateCart(opts)
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } })
  return getCart(opts)
}
