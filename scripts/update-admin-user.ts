import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/password.js'

const OLD_EMAIL = 'admin@mebix.local'
const NEW_EMAIL = 'admin'
const PASSWORD = 'wesdxcoifg12QAZ'
const NAME = 'Admin'

async function main() {
  const prisma = new PrismaClient()
  try {
    const passwordHash = await hashPassword(PASSWORD)
    const existing =
      (await prisma.user.findUnique({ where: { email: OLD_EMAIL } })) ||
      (await prisma.user.findUnique({ where: { email: NEW_EMAIL } }))

    if (!existing) {
      const user = await prisma.user.create({
        data: {
          email: NEW_EMAIL,
          passwordHash,
          name: NAME,
          role: 'ADMIN',
        },
        select: { id: true, email: true, name: true, role: true },
      })
      console.log(JSON.stringify({ ok: true, action: 'created', user }, null, 2))
      return
    }

    const user = await prisma.user.update({
      where: { id: existing.id },
      data: {
        email: NEW_EMAIL,
        passwordHash,
        name: existing.name || NAME,
        role: 'ADMIN',
      },
      select: { id: true, email: true, name: true, role: true },
    })
    console.log(JSON.stringify({ ok: true, action: 'updated', user }, null, 2))
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
