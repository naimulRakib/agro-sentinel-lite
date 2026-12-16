import { angleBetweenDeg, bearingDeg, distanceKm, normaliseDeg, type LatLng } from './geo'
import { EXPOSURE } from './thresholds'

export interface MapSource extends LatLng { id: string; name: string; type: string; coneDeg: number; activeMonths: number[] }

/**
 * Mapped sites around a plot and whether this hour's wind points from them to it. A picture of direction
 * only: the scores use the 7-day plume model, not this.
 */
export function plumesNow(field: LatLng, sources: MapSource[], windFromDeg: number, now: Date, limit = 60) {
  const month = new Date(now.getTime() + 6 * 3_600_000).getUTCMonth() + 1
  const toward = normaliseDeg(windFromDeg + 180)
  return sources
    .filter((s) => !s.activeMonths.length || s.activeMonths.includes(month))
    .map((s) => ({ ...s, km: distanceKm(s, field) }))
    .filter((s) => s.km <= EXPOSURE.maxDistanceKm)
    .map((s) => ({ ...s, reaches: angleBetweenDeg(bearingDeg(s, field), toward) <= s.coneDeg / 2 }))
    .sort((a, b) => Number(b.reaches) - Number(a.reaches) || a.km - b.km)
    .slice(0, limit)
}
