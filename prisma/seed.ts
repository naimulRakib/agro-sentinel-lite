import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import osm from '../data/osm-sources.json'
import { DISEASES, FARMS, ZONES } from './seed-data'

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

  await db.user.upsert({
    where: { email: 'officer1@gmail.com' },
    update: {},
    create: { email: 'officer1@gmail.com', passwordHash, role: 'officer', name: 'Demo Officer', district: 'Gazipur' },
  })
  await db.user.upsert({
    where: { email: 'field1@gmail.com' },
    update: {},
    create: { email: 'field1@gmail.com', passwordHash, role: 'field', name: 'Demo Field Worker', district: 'Gazipur' },
  })
  await db.user.upsert({
    where: { email: 'admin1@gmail.com' },
    update: {},
    create: { email: 'admin1@gmail.com', passwordHash, role: 'admin', name: 'Demo Admin', district: null },
  })

  for (const d of DISEASES) await db.disease.upsert({ where: { id: d.id }, update: d, create: d })
  await db.zoneRisk.deleteMany() // drops the unsourced placeholder rows an older seed may have left
  for (const z of ZONES) await db.zoneRisk.upsert({ where: { district: z.district }, update: z, create: z })

  await db.factory.deleteMany()
  await db.factory.createMany({
    data: osm.sources.map((s) => ({
      name: s.name, type: s.type, lat: s.lat, lng: s.lng, baseLoad: s.baseLoad, coneDeg: 45, illustrative: false,
      // Brick kilns here fire in the dry season only.
      activeMonths: s.type === 'brick_kiln' ? [11, 12, 1, 2, 3, 4] : [],
    })),
  })

  if ((await db.farm.count({ where: { userId: farmer.id } })) === 0) {
    await db.farm.createMany({ data: FARMS.map((f) => ({ ...f, userId: farmer.id })) })
  }

  // Example figures so the demo plots can show money at stake. Only fills plots with none entered.
  for (const [i, f] of FARMS.entries()) {
    await db.farm.updateMany({
      where: { userId: farmer.id, name: f.name, pricePerMaund: null, expectedMaund: null, sprayCostBdt: null },
      data: { pricePerMaund: 1200, expectedMaund: [16, 24, 20][i], sprayCostBdt: 350 },
    })
  }

  await seedDemoScans()

  console.log(`Seeded ${DISEASES.length} diseases, ${osm.sources.length} OpenStreetMap sources, ${FARMS.length} demo farms.`)
}

/** Synthetic scans for the area dashboard. Every one is flagged isDemoData and shown as such. */
async function seedDemoScans() {
  // Its own account, which nobody can log into, so no real user's history is touched.
  const owner = await db.user.upsert({
    where: { email: 'synthetic@demo.invalid' }, update: {},
    create: { email: 'synthetic@demo.invalid', passwordHash: 'no-login', name: 'Synthetic demo data' },
  })
  await db.farm.deleteMany({ where: { userId: owner.id } }) // cascades to the old synthetic scans

  let seed = 42
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 // same data every run
  const causes = ['biotic', 'abiotic', 'heavy_metal', 'unknown']
  for (const [i, centre] of FARMS.entries()) {
    for (let plot = 0; plot < 10; plot++) {
      const farm = await db.farm.create({
        data: { ...centre, name: `Synthetic plot ${i}-${plot}`, userId: owner.id, lat: centre.lat + (random() - 0.5) * 0.05, lng: centre.lng + (random() - 0.5) * 0.05 },
      })
      await db.scan.createMany({
        data: Array.from({ length: 5 }, () => {
          const cause = random() < 0.6 ? ['abiotic', 'biotic', 'heavy_metal'][i] : causes[Math.floor(random() * 4)]
          const score = (c: string) => (c === cause ? 0.6 + random() * 0.3 : random() * 0.35)
          return {
            userId: owner.id, farmId: farm.id, isDemoData: true,
            createdAt: new Date(Date.now() - random() * 30 * 86_400_000),
            primaryCause: cause, abstained: cause === 'unknown', spraySuppressed: cause === 'abiotic' || cause === 'heavy_metal',
            bioticScore: score('biotic'), abioticScore: score('abiotic'), metalScore: score('heavy_metal'),
          }
        }),
      })
    }
  }
}

main().finally(() => db.$disconnect())
