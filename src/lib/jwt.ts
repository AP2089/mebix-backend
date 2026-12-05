import jwt from 'jsonwebtoken'
import { config } from '../config/index.js'
import type { Role } from '@prisma/client'

export type AccessTokenPayload = {
  sub: string
  email: string
  role: Role
  type: 'access'
}

export type RefreshTokenPayload = {
  sub: string
  type: 'refresh'
  jti: string
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpires as jwt.SignOptions['expiresIn'],
  })
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'refresh' }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpires as jwt.SignOptions['expiresIn'],
  })
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, config.jwt.accessSecret) as AccessTokenPayload
  if (payload.type !== 'access') throw new Error('Invalid token type')
  return payload
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const payload = jwt.verify(token, config.jwt.refreshSecret) as RefreshTokenPayload
  if (payload.type !== 'refresh') throw new Error('Invalid token type')
  return payload
}

export function parseExpiryToDate(expires: string): Date {
  const match = /^(\d+)([smhd])$/.exec(expires)
  if (!match) return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const n = Number(match[1])
  const unit = match[2]
  const mult =
    unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000
  return new Date(Date.now() + n * mult)
}
