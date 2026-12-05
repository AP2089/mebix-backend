import { Router } from 'express'
import { authRouter } from './auth.routes.js'
import { categoriesRouter } from './categories.routes.js'
import { productsRouter } from './products.routes.js'
import { filtersRouter } from './filters.routes.js'
import { searchRouter } from './search.routes.js'
import { cartRouter } from './cart.routes.js'
import { ordersRouter } from './orders.routes.js'
import { constructorRouter } from './constructor.routes.js'
import { contactRouter } from './contact.routes.js'
import { cmsRouter } from './cms.routes.js'
import { crmRouter } from './crm.routes.js'

export const apiRouter = Router()

apiRouter.use('/auth', authRouter)
apiRouter.use('/categories', categoriesRouter)
apiRouter.use('/products', productsRouter)
apiRouter.use('/filters', filtersRouter)
apiRouter.use('/search', searchRouter)
apiRouter.use('/cart', cartRouter)
apiRouter.use('/orders', ordersRouter)
apiRouter.use('/constructor', constructorRouter)
apiRouter.use('/contact', contactRouter)
apiRouter.use('/cms', cmsRouter)
apiRouter.use('/crm', crmRouter)
