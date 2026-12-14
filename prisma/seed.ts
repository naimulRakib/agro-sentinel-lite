import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { DISEASES, FACTORIES, FARMS, ZONES } from './seed-data'

const db = new PrismaClient()

async function main() {
  // The demo password is public on the login page; these accounts hold demo data only.
  const passwordHash = await bcrypt.hash('12345678', 10)
  const farmer = await db.user.upsert({
    where: { email: 'farmer1@gmail.com' },
    update: {},
    create: { email: 'farmer1@gmail.com', passwordHash, role: 'farmer', name: 'Demo Farmer', district: 'Dhaka' },
  })
  await db.user.upsert({
    where: { email: 'dealer1@gmail.com' },
    update: {},
    create: { email: 'dealer1@gmail.com', passwordHash, role: 'dealer', name: 'Demo Dealer', district: 'Dhaka' },
  })

  for (const d of DISEASES) await db.disease.upsert({ where: { id: d.id }, update: d, create: d })
  for (const z of ZONES) await db.zoneRisk.upsert({ where: { district: z.district }, update: z, create: z })

  await db.factory.deleteMany({ where: { illustrative: true } })
  await db.factory.createMany({ data: FACTORIES })

  if ((await db.farm.count({ where: { userId: farmer.id } })) === 0) {
    await db.farm.createMany({ data: FARMS.map((f) => ({ ...f, userId: farmer.id })) })
  }

  console.log(`Seeded ${DISEASES.length} diseases, ${FACTORIES.length} sources, ${FARMS.length} demo farms.`)
}

main().finally(() => db.$disconnect())
