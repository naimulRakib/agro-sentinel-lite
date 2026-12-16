import 'server-only'
import { db } from '../db'
import { clustersNear, findClusters, OUTBREAK } from '../engine/alerts'
import { districtSummary } from '../engine/districts'

/** ~1 km grid, so a dealer never sees exactly whose field it is. */
const blur = (n: number) => Math.round(n * 100) / 100

/** Only scans whose owner chose to share, plus labelled demo data. No names, photos or plot ids. */
export async function dealerOverview(now = new Date()) {
  const scans = await db.scan.findMany({
    where: { OR: [{ consentShare: true }, { isDemoData: true }], createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } },
    include: { farm: { select: { lat: true, lng: true, district: true } } },
    orderBy: { createdAt: 'desc' },
  })
  const points = scans.map((s) => ({
    lat: blur(s.farm.lat), lng: blur(s.farm.lng), district: s.farm.district,
    cause: s.primaryCause, at: s.createdAt, sprayBlocked: s.spraySuppressed, demo: s.isDemoData,
  }))
  return {
    points,
    alerts: findClusters(points, now),
    districts: districtSummary(points, now),
    totals: {
      scans: points.length,
      demo: points.filter((p) => p.demo).length,
      sprayBlocked: points.filter((p) => p.sprayBlocked).length,
      undecided: points.filter((p) => p.cause === 'unknown').length,
    },
  }
}

/**
 * Clusters near a farmer's plot, from other farms' shared scans of the past week (and labelled demo
 * data). The farmer sees only a cause, a count and a rounded distance, never whose scans they were.
 */
export async function alertsNearPlot(farm: { id: string; lat: number; lng: number }, now = new Date()) {
  const scans = await db.scan.findMany({
    where: {
      farmId: { not: farm.id },
      OR: [{ consentShare: true }, { isDemoData: true }],
      createdAt: { gte: new Date(now.getTime() - OUTBREAK.days * 86_400_000), lte: now },
    },
    select: { primaryCause: true, createdAt: true, isDemoData: true, farm: { select: { lat: true, lng: true, district: true } } },
  })
  const sightings = scans.map((s) => ({ lat: s.farm.lat, lng: s.farm.lng, district: s.farm.district, cause: s.primaryCause, at: s.createdAt }))
  return { clusters: clustersNear(findClusters(sightings, now), farm), includesDemo: scans.some((s) => s.isDemoData) }
}
