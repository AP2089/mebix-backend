import { Router } from 'express'
import { requireAuth, requireStaff, requireStaffWrite } from '../middleware/auth.js'
import { imageUpload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import { idParamSchema, paginationSchema } from '../schemas/common.js'
import { categoryCreateSchema, categoryUpdateSchema } from '../schemas/categories.js'
import {
  productCreateSchema,
  productListQuerySchema,
  productUpdateSchema,
} from '../schemas/products.js'
import { orderStatusSchema } from '../schemas/orders.js'
import {
  constructorOptionSchema,
  constructorOptionUpdateSchema,
} from '../schemas/constructor.js'
import * as productsService from '../services/products.service.js'
import * as categoriesService from '../services/categories.service.js'
import * as ordersService from '../services/orders.service.js'
import * as contactService from '../services/contact.service.js'
import * as constructorService from '../services/constructor.service.js'

export const cmsRouter = Router()

cmsRouter.use(requireAuth, requireStaff)

cmsRouter.post('/upload', requireStaffWrite, (req, res, next) => {
  imageUpload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        error: { code: 'UPLOAD_ERROR', message: err.message || 'Upload failed' },
      })
    }
    if (!req.file) {
      return res.status(400).json({
        error: { code: 'UPLOAD_ERROR', message: 'File is required' },
      })
    }
    const url = `/uploads/${req.file.filename}`
    return res.status(201).json({
      url,
      filename: req.file.filename,
      size: req.file.size,
      mimeType: req.file.mimetype,
    })
  })
})

// Products
cmsRouter.get('/products', validate({ query: productListQuerySchema }), async (req, res, next) => {
  try {
    const result = await productsService.listProducts(req.query as never, true)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

cmsRouter.get('/products/:id', validate({ params: idParamSchema }), async (req, res, next) => {
  try {
    const product = await productsService.getProductById(req.params.id)
    res.json(product)
  } catch (err) {
    next(err)
  }
})

cmsRouter.post(
  '/products',
  requireStaffWrite,
  validate({ body: productCreateSchema }),
  async (req, res, next) => {
    try {
      const product = await productsService.createProduct(req.body, req.user!.sub)
      res.status(201).json(product)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.patch(
  '/products/:id',
  requireStaffWrite,
  validate({ params: idParamSchema, body: productUpdateSchema }),
  async (req, res, next) => {
    try {
      const product = await productsService.updateProduct(req.params.id, req.body, req.user!.sub)
      res.json(product)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.delete(
  '/products/:id',
  requireStaffWrite,
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const result = await productsService.deleteProduct(req.params.id, req.user!.sub)
      res.json(result)
    } catch (err) {
      next(err)
    }
  },
)

// Categories
cmsRouter.get('/categories', async (_req, res, next) => {
  try {
    const items = await categoriesService.listCategories()
    res.json({ items })
  } catch (err) {
    next(err)
  }
})

cmsRouter.post(
  '/categories',
  requireStaffWrite,
  validate({ body: categoryCreateSchema }),
  async (req, res, next) => {
    try {
      const category = await categoriesService.createCategory(req.body, req.user!.sub)
      res.status(201).json(category)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.patch(
  '/categories/:id',
  requireStaffWrite,
  validate({ params: idParamSchema, body: categoryUpdateSchema }),
  async (req, res, next) => {
    try {
      const category = await categoriesService.updateCategory(req.params.id, req.body, req.user!.sub)
      res.json(category)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.delete(
  '/categories/:id',
  requireStaffWrite,
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const result = await categoriesService.deleteCategory(req.params.id, req.user!.sub)
      res.json(result)
    } catch (err) {
      next(err)
    }
  },
)

// Orders status
cmsRouter.get('/orders', validate({ query: paginationSchema }), async (req, res, next) => {
  try {
    const q = req.query as unknown as { page: number; limit: number }
    const result = await ordersService.listOrders(q)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

cmsRouter.patch(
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

// Messages
cmsRouter.get('/messages', validate({ query: paginationSchema }), async (req, res, next) => {
  try {
    const q = req.query as unknown as { page: number; limit: number }
    const result = await contactService.listMessages(q.page, q.limit)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

cmsRouter.patch(
  '/messages/:id/read',
  requireStaffWrite,
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const message = await contactService.markMessageRead(req.params.id, req.user!.sub)
      res.json(message)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.delete(
  '/messages/:id',
  requireStaffWrite,
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const result = await contactService.deleteMessage(req.params.id, req.user!.sub)
      res.json(result)
    } catch (err) {
      next(err)
    }
  },
)

// Constructor options
cmsRouter.post(
  '/constructor/options',
  requireStaffWrite,
  validate({ body: constructorOptionSchema }),
  async (req, res, next) => {
    try {
      const option = await constructorService.createOption(req.body, req.user!.sub)
      res.status(201).json(option)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.patch(
  '/constructor/options/:id',
  requireStaffWrite,
  validate({ params: idParamSchema, body: constructorOptionUpdateSchema }),
  async (req, res, next) => {
    try {
      const option = await constructorService.updateOption(req.params.id, req.body, req.user!.sub)
      res.json(option)
    } catch (err) {
      next(err)
    }
  },
)

cmsRouter.delete(
  '/constructor/options/:id',
  requireStaffWrite,
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const result = await constructorService.deleteOption(req.params.id, req.user!.sub)
      res.json(result)
    } catch (err) {
      next(err)
    }
  },
)
