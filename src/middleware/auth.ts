import type { NextFunction, Request, Response } from 'express'
import type { Role } from '@prisma/client'
import { forbidden, unauthorized } from '../lib/errors.js'
import { verifyAccessToken, type AccessTokenPayload } from '../lib/jwt.js'

export type AuthUser = AccessTokenPayload

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
      sessionId?: string
    }
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return next()
  try {
    req.user = verifyAccessToken(header.slice(7))
  } catch {
    // ignore invalid optional token
  }
  next()
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return next(unauthorized())
  try {
    req.user = verifyAccessToken(header.slice(7))
    next()
  } catch {
    next(unauthorized('Invalid or expired token'))
  }
}

export function requireRoles(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized())
    if (!roles.includes(req.user.role)) return next(forbidden())
    next()
  }
}

/** Доступ в CMS/CRM: сотрудники и demo read-only (GUEST) */
export const requireStaff = requireRoles('EDITOR', 'ADMIN', 'GUEST')
/** Создание / изменение / удаление — без GUEST */
export const requireStaffWrite = requireRoles('EDITOR', 'ADMIN')
export const requireAdmin = requireRoles('ADMIN')

export function attachSessionId(req: Request, _res: Response, next: NextFunction) {
  const sid = req.header('X-Session-Id')
  if (sid) req.sessionId = sid
  next()
}
