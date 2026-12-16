import { distanceKm, type LatLng } from './geo'

export const OUTBREAK = { minScans: 5, radiusKm: 5, days: 7 } as const

export interface Sighting extends LatLng {
  cause: string
  district: string
  at: Date
}

/** Groups of recent scans with the same cause close together. Each scan joins one alert at most. */
export function findClusters(sightings: Sighting[], now: Date) {
  let pool = sightings.filter((s) => s.cause !== 'unknown' && now.getTime() - s.at.getTime() <= OUTBREAK.days * 86_400_000)
  const alerts: { cause: string; district: string; lat: number; lng: number; count: number }[] = []
  for (;;) {
    let best: Sighting[] = []
    for (const centre of pool) {
      const group = pool.filter((s) => s.cause === centre.cause && distanceKm(centre, s) <= OUTBREAK.radiusKm)
      if (group.length > best.length) best = group
    }
    if (best.length < OUTBREAK.minScans) return alerts
    alerts.push({
      cause: best[0].cause, district: best[0].district, count: best.length,
      lat: best.reduce((s, p) => s + p.lat, 0) / best.length,
      lng: best.reduce((s, p) => s + p.lng, 0) / best.length,
    })
    pool = pool.filter((s) => !best.includes(s))
  }
}

export type Cluster = ReturnType<typeof findClusters>[number]

/** Clusters whose centre lies within `radiusKm` of a plot, nearest first, with the distance rounded to 0.1 km. */
export function clustersNear(clusters: Cluster[], plot: LatLng, radiusKm: number = OUTBREAK.radiusKm) {
  return clusters
    .map((c) => ({ ...c, km: Math.round(distanceKm(plot, c) * 10) / 10 }))
    .filter((c) => c.km <= radiusKm)
    .sort((a, b) => a.km - b.km)
}
