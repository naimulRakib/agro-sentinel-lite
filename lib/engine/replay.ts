import { computeExposure, type PollutionSource, type WindHour } from './exposure'
import { distanceKm, type LatLng } from './geo'
import { EXPOSURE } from './thresholds'

/** Everything the map needs, saved with a scan so it can be replayed exactly. */
export interface Replay {
  field: LatLng
  sources: { id: string; name: string; lat: number; lng: number; coneDeg: number }[]
  hours: { time: string; fromDeg: number; speedKmh: number; sourceIds: string[] }[]
}

export function buildReplay(field: LatLng, sources: PollutionSource[], wind: WindHour[], now: Date): Replay {
  const near = sources.filter((s) => distanceKm(s, field) <= EXPOSURE.maxDistanceKm)
  const exposure = computeExposure(field, near, wind, now)
  // In a dense area hundreds of sources can be in range: keep the ones that mattered most.
  const shown = new Set(exposure.sources.slice(0, EXPOSURE.maxMapSources).map((s) => s.id))
  if (!shown.size) for (const s of [...near].sort((a, b) => distanceKm(a, field) - distanceKm(b, field)).slice(0, 5)) shown.add(s.id)
  const { series } = exposure
  const byTime = new Map(wind.map((w) => [w.time, w]))
  return {
    field: { lat: field.lat, lng: field.lng },
    sources: near.filter((s) => shown.has(s.id)).map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, coneDeg: s.coneDeg ?? EXPOSURE.defaultConeDeg })),
    hours: series.map((h) => ({ time: h.time, sourceIds: h.sourceIds.filter((id) => shown.has(id)), fromDeg: byTime.get(h.time)!.fromDeg, speedKmh: byTime.get(h.time)!.speedKmh })),
  }
}
