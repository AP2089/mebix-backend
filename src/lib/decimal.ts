import { Prisma } from '@prisma/client'

export function toNumber(value: Prisma.Decimal | number | string | null | undefined): number {
  if (value == null) return 0
  if (typeof value === 'number') return value
  return Number(value)
}

export function money(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value)
}
