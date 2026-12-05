import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/prisma.js'
import { unauthorized } from '../lib/errors.js'
import { verifyPassword } from '../lib/password.js'
import {
  parseExpiryToDate,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../lib/jwt.js'
import { config } from '../config/index.js'
import type { LoginInput } from '../schemas/auth.js'

function publicUser(user: { id: string; email: string; name: string | null; role: string }) {
  return { id: user.id, email: user.email, name: user.name, role: user.role }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } })
  if (!user) throw unauthorized('Invalid credentials')

  const ok = await verifyPassword(input.password, user.passwordHash)
  if (!ok) throw unauthorized('Invalid credentials')

  const jti = randomUUID()
  const refreshToken = signRefreshToken({ sub: user.id, jti })
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  })

  await prisma.refreshToken.create({
    data: {
      id: jti,
      token: refreshToken,
      userId: user.id,
      expiresAt: parseExpiryToDate(config.jwt.refreshExpires),
    },
  })

  return {
    accessToken,
    refreshToken,
    user: publicUser(user),
  }
}

export async function refresh(refreshToken: string) {
  let payload
  try {
    payload = verifyRefreshToken(refreshToken)
  } catch {
    throw unauthorized('Invalid refresh token')
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } })
  if (!stored || stored.expiresAt < new Date() || stored.userId !== payload.sub) {
    throw unauthorized('Refresh token expired or revoked')
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } })
  if (!user) throw unauthorized('User not found')

  await prisma.refreshToken.delete({ where: { id: stored.id } })

  const jti = randomUUID()
  const newRefresh = signRefreshToken({ sub: user.id, jti })
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  })

  await prisma.refreshToken.create({
    data: {
      id: jti,
      token: newRefresh,
      userId: user.id,
      expiresAt: parseExpiryToDate(config.jwt.refreshExpires),
    },
  })

  return {
    accessToken,
    refreshToken: newRefresh,
    user: publicUser(user),
  }
}

export async function logout(refreshToken?: string) {
  if (!refreshToken) return { ok: true }
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } })
  return { ok: true }
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  })
  if (!user) throw unauthorized()
  return user
}
