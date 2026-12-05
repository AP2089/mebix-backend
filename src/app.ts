import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { config } from './config/index.js'
import { apiRouter } from './routes/index.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'
import { globalRateLimit } from './middleware/rateLimit.js'

export function createApp() {
  const app = express()

  app.set('trust proxy', 1)

  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    next()
  })

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (config.corsOrigins.includes(origin)) return callback(null, true)
        return callback(null, false)
      },
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: true }))
  app.use(globalRateLimit)

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send('User-agent: *\nDisallow: /\n')
  })

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'mebix-backend' })
  })

  app.use('/uploads', express.static(path.resolve(config.uploadDir)))
  app.use('/media', express.static(path.resolve('media')))
  app.use('/api', apiRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
