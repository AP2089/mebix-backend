import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { badRequest, notFound } from '../lib/errors.js'
import { money, toNumber } from '../lib/decimal.js'
import { writeAuditLog } from '../lib/audit.js'
import type {
  ConstructorConfigInput,
  ConstructorQuoteInput,
} from '../schemas/constructor.js'
import type { constructorOptionSchema, constructorOptionUpdateSchema } from '../schemas/constructor.js'
import type { z } from 'zod'

type OptionCreate = z.infer<typeof constructorOptionSchema>
type OptionUpdate = z.infer<typeof constructorOptionUpdateSchema>

function serializeType<
  T extends {
    basePrice: unknown
    pricePerM2: unknown
    options?: Array<{ priceDelta: unknown }>
  },
>(type: T) {
  return {
    ...type,
    basePrice: toNumber(type.basePrice as never),
    pricePerM2: toNumber(type.pricePerM2 as never),
    options: type.options?.map((o) => ({
      ...o,
      priceDelta: toNumber(o.priceDelta as never),
    })),
  }
}

export async function listConstructorTypes() {
  const types = await prisma.constructorType.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      options: { orderBy: [{ groupKey: 'asc' }, { sortOrder: 'asc' }] },
    },
  })
  return types.map(serializeType)
}

export async function getConstructorType(slug: string) {
  const type = await prisma.constructorType.findUnique({
    where: { slug },
    include: {
      options: { orderBy: [{ groupKey: 'asc' }, { sortOrder: 'asc' }] },
      rules: true,
    },
  })
  if (!type || !type.isActive) throw notFound('Constructor type not found')
  return serializeType(type)
}

export async function quote(input: ConstructorQuoteInput) {
  const type = await prisma.constructorType.findUnique({
    where: { slug: input.typeSlug },
    include: { options: true },
  })
  if (!type || !type.isActive) throw notFound('Constructor type not found')

  if (
    input.widthMm < type.minWidthMm ||
    input.widthMm > type.maxWidthMm ||
    input.heightMm < type.minHeightMm ||
    input.heightMm > type.maxHeightMm ||
    input.depthMm < type.minDepthMm ||
    input.depthMm > type.maxDepthMm
  ) {
    throw badRequest('Dimensions out of allowed range', {
      width: [type.minWidthMm, type.maxWidthMm],
      height: [type.minHeightMm, type.maxHeightMm],
      depth: [type.minDepthMm, type.maxDepthMm],
    })
  }

  const areaM2 = (input.widthMm / 1000) * (input.heightMm / 1000)
  let price = toNumber(type.basePrice) + areaM2 * toNumber(type.pricePerM2)

  const selectedOptions: Array<{ key: string; title: string; priceDelta: number }> = []
  for (const [groupKey, optionKey] of Object.entries(input.options)) {
    const opt = type.options.find((o) => o.key === optionKey && o.groupKey === groupKey)
    if (!opt) {
      const byKey = type.options.find((o) => o.key === optionKey)
      if (!byKey) throw badRequest(`Unknown option: ${optionKey}`)
      price += toNumber(byKey.priceDelta)
      selectedOptions.push({
        key: byKey.key,
        title: byKey.title,
        priceDelta: toNumber(byKey.priceDelta),
      })
    } else {
      price += toNumber(opt.priceDelta)
      selectedOptions.push({
        key: opt.key,
        title: opt.title,
        priceDelta: toNumber(opt.priceDelta),
      })
    }
  }

  const summary = `${type.title} ${input.widthMm}×${input.heightMm}×${input.depthMm} мм`
  return {
    typeSlug: type.slug,
    typeTitle: type.title,
    dimensions: {
      widthMm: input.widthMm,
      heightMm: input.heightMm,
      depthMm: input.depthMm,
    },
    areaM2: Math.round(areaM2 * 100) / 100,
    selectedOptions,
    price: Math.round(price),
    summary,
  }
}

export async function saveConfig(input: ConstructorConfigInput) {
  const quoted = await quote(input)
  const type = await prisma.constructorType.findUnique({ where: { slug: input.typeSlug } })
  if (!type) throw notFound('Constructor type not found')

  const config = await prisma.constructorConfig.create({
    data: {
      typeId: type.id,
      payload: {
        widthMm: input.widthMm,
        heightMm: input.heightMm,
        depthMm: input.depthMm,
        options: input.options,
      } as Prisma.InputJsonValue,
      price: money(quoted.price),
      summary: input.summary ?? quoted.summary,
    },
  })

  return {
    id: config.id,
    price: toNumber(config.price),
    summary: config.summary,
    payload: config.payload,
    createdAt: config.createdAt,
  }
}

export async function createOption(data: OptionCreate, userId: string) {
  const option = await prisma.constructorOption.create({ data })
  await writeAuditLog({
    userId,
    action: 'CREATE',
    entity: 'ConstructorOption',
    entityId: option.id,
  })
  return { ...option, priceDelta: toNumber(option.priceDelta) }
}

export async function updateOption(id: string, data: OptionUpdate, userId: string) {
  const option = await prisma.constructorOption.update({ where: { id }, data })
  await writeAuditLog({
    userId,
    action: 'UPDATE',
    entity: 'ConstructorOption',
    entityId: option.id,
  })
  return { ...option, priceDelta: toNumber(option.priceDelta) }
}

export async function deleteOption(id: string, userId: string) {
  await prisma.constructorOption.delete({ where: { id } })
  await writeAuditLog({
    userId,
    action: 'DELETE',
    entity: 'ConstructorOption',
    entityId: id,
  })
  return { ok: true }
}
