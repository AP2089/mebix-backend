import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/password.js'

const CANDIDATE_LOGINS = ['гость', 'guest', 'guest@mebix.local']
const LOGIN = 'guest'
const PASSWORD = 'guest'
const NAME = 'гость'

async function main() {
  const prisma = new PrismaClient()
  try {
    const passwordHash = await hashPassword(PASSWORD)
    let existing = null
    for (const email of CANDIDATE_LOGINS) {
      existing = await prisma.user.findUnique({ where: { email } })
      if (existing) break
    }

    if (!existing) {
      const user = await prisma.user.create({
        data: {
          email: LOGIN,
          passwordHash,
          name: NAME,
          role: 'GUEST',
        },
        select: { id: true, email: true, name: true, role: true },
      })
      console.log(JSON.stringify({ ok: true, action: 'created', user, password: PASSWORD }, null, 2))
      return
    }

    const user = await prisma.user.update({
      where: { id: existing.id },
      data: {
        email: LOGIN,
        passwordHash,
        name: NAME,
        role: 'GUEST',
      },
      select: { id: true, email: true, name: true, role: true },
    })
    console.log(JSON.stringify({ ok: true, action: 'updated', user, password: PASSWORD }, null, 2))
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
