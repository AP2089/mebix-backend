import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/password.js'

const EMAIL = 'guest'
const PASSWORD = 'guest'
const NAME = 'гость'

async function main() {
  const prisma = new PrismaClient()
  try {
    const passwordHash = await hashPassword(PASSWORD)
    const user = await prisma.user.upsert({
      where: { email: EMAIL },
      create: {
        email: EMAIL,
        passwordHash,
        name: NAME,
        role: 'GUEST',
      },
      update: {
        passwordHash,
        name: NAME,
        role: 'GUEST',
      },
      select: { id: true, email: true, name: true, role: true },
    })
    console.log(JSON.stringify({ ok: true, user, password: PASSWORD }, null, 2))
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
