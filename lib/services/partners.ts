import 'server-only'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { db } from '../db'
import { buildFeed, type BuyerType, type FeedScan } from '../engine/feed'
import type { StoredTrace } from './trace'
import { isoWeek } from './week'

export const MAX_KEYS_PER_OWNER = 10
const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')

/** Plots appear as a salted hash, so a buyer can follow one plot over weeks without learning which it is. */
const plotHash = (farmId: string) => 'P-' + createHmac('sha256', process.env.AUTH_SECRET ?? '').update(farmId).digest('hex').slice(0, 8)

/** Returns the key once; only its hash is kept. */
export async function createBuyer(ownerId: string, input: { orgName: string; orgType: BuyerType; districts: string[] }) {
  if ((await db.dataBuyer.count({ where: { ownerId, isActive: true } })) >= MAX_KEYS_PER_OWNER) return null
  const key = 'as_' + randomBytes(24).toString('base64url')
  const buyer = await db.dataBuyer.create({
    data: { ownerId, orgName: input.orgName, orgType: input.orgType, districts: input.districts, keyHash: hashKey(key), keyPrefix: key.slice(0, 7) },
  })
  return { id: buyer.id, key }
}

export const revokeBuyer = (ownerId: string, id: string) => db.dataBuyer.updateMany({ where: { id, ownerId }, data: { isActive: false } })

export const buyersOf = (ownerId: string) =>
  db.dataBuyer.findMany({
    where: { ownerId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, orgName: true, orgType: true, keyPrefix: true, districts: true, isActive: true, createdAt: true, exports: { orderBy: { at: 'desc' }, take: 5 } },
  })

export async function buyerFromKey(key: string | null) {
  if (!key || !key.startsWith('as_')) return null
  return db.dataBuyer.findFirst({ where: { keyHash: hashKey(key), isActive: true } })
}

/** Builds the buyer's feed and records the pull. Licensed districts limit what any request can see. */
export async function pullFeed(buyer: { id: string; orgType: string; districts: unknown }, query: { district: string | null; days: number; format: 'json' | 'csv' }, now = new Date()) {
  const licensed = (buyer.districts as string[]) ?? []
  if (query.district && licensed.length && !licensed.includes(query.district)) return null
  const districts = query.district ? [query.district] : licensed
  const scans = await db.scan.findMany({
    where: {
      OR: [{ consentShare: true }, { isDemoData: true }],
      createdAt: { gte: new Date(now.getTime() - query.days * 86_400_000) },
      ...(districts.length ? { farm: { district: { in: districts } } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 5000,
    select: { farmId: true, createdAt: true, primaryCause: true, spraySuppressed: true, abioticScore: true, metalScore: true, officerCause: true, verifiedAt: true, isDemoData: true, trace: true, farm: { select: { district: true } } },
  })
  const feedScans: FeedScan[] = scans.map((s) => ({
    plotHash: plotHash(s.farmId),
    district: s.farm.district,
    week: isoWeek(s.createdAt),
    primaryCause: s.primaryCause,
    spraySuppressed: s.spraySuppressed,
    abioticScore: s.abioticScore,
    metalScore: s.metalScore,
    topSource: (s.trace as unknown as StoredTrace | null)?.sources?.[0]?.name ?? null,
    officerCause: s.verifiedAt ? s.officerCause : null, // only blind officer labels, not the farmer's own report
    demo: s.isDemoData,
  }))
  const rows = buildFeed(buyer.orgType as BuyerType, feedScans)
  await db.dataExport.create({ data: { buyerId: buyer.id, format: query.format, district: query.district, records: rows.length } })
  return rows
}
