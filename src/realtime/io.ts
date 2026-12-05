import type { Server as HttpServer } from 'node:http'
import type { Role } from '@prisma/client'
import { Server } from 'socket.io'
import { config } from '../config/index.js'
import { verifyAccessToken, type AccessTokenPayload } from '../lib/jwt.js'

const STAFF_ROLES: Role[] = ['EDITOR', 'ADMIN', 'GUEST']
export const STAFF_ROOM = 'staff'

export const RealtimeEvents = {
  ORDER_CREATED: 'order:created',
  ORDER_UPDATED: 'order:updated',
  MESSAGE_CREATED: 'message:created',
  MESSAGE_UPDATED: 'message:updated',
  MESSAGE_DELETED: 'message:deleted',
} as const

let io: Server | null = null

declare module 'socket.io' {
  interface SocketData {
    user: AccessTokenPayload
  }
}

export function initRealtime(httpServer: HttpServer) {
  io = new Server(httpServer, {
    path: '/socket.io',
    cors: {
      origin: config.corsOrigins,
      credentials: true,
    },
  })

  io.use((socket, next) => {
    const authToken = socket.handshake.auth?.token
    const header = socket.handshake.headers.authorization
    const token =
      (typeof authToken === 'string' && authToken) ||
      (typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : undefined)

    if (!token) return next(new Error('Unauthorized'))

    try {
      const payload = verifyAccessToken(token)
      if (!STAFF_ROLES.includes(payload.role)) return next(new Error('Forbidden'))
      socket.data.user = payload
      next()
    } catch {
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', (socket) => {
    socket.join(STAFF_ROOM)
    socket.on('error', (err) => {
      console.error('[socket] client error', socket.id, err.message)
    })
  })

  io.engine.on('connection_error', (err) => {
    console.error('[socket] connection_error', err.message)
  })

  return io
}

export function emitToStaff(event: string, payload: unknown) {
  if (!io) return
  io.to(STAFF_ROOM).emit(event, payload)
}
