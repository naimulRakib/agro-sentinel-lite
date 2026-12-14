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
  const { series } = computeExposure(field, near, wind, now)
  const byTime = new Map(wind.map((w) => [w.time, w]))
  return {
    field: { lat: field.lat, lng: field.lng },
    sources: near.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, coneDeg: s.coneDeg ?? EXPOSURE.defaultConeDeg })),
    hours: series.map((h) => ({ time: h.time, sourceIds: h.sourceIds, fromDeg: byTime.get(h.time)!.fromDeg, speedKmh: byTime.get(h.time)!.speedKmh })),
  }
}
