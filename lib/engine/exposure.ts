import { angleBetweenDeg, bearingDeg, distanceKm, normaliseDeg, type LatLng } from './geo'
import { EXPOSURE } from './thresholds'

export interface PollutionSource extends LatLng {
  id: string
  name: string
  /** Relative emission strength; 1 is a typical source. */
  baseLoad: number
  /** Full width of the plume cone in degrees. */
  coneDeg?: number
  /** Months (1-12) the source operates; omit for all year. */
  activeMonths?: number[]
}

export interface WindHour {
  /** ISO 8601 timestamp with a zone, e.g. 2026-12-14T09:00:00Z. */
  time: string
  speedKmh: number
  /** Meteorological convention: the direction the wind blows FROM. */
  fromDeg: number
}

export interface SourceDose {
  id: string
  name: string
  dose: number
  hoursDownwind: number
  distanceKm: number
}

export interface Exposure {
  totalDose: number
  /** totalDose scaled to 0..1. */
  level: number
  /** Sources that reached the field, strongest first. */
  sources: SourceDose[]
  /** Dose per hour across all sources, oldest first. Drives the map replay. */
  series: { time: string; dose: number; sourceIds: string[] }[]
}

/** Dose one source delivers to the field during one hour of wind. 0 if the field is not downwind. */
export function hourlyDose(source: PollutionSource, field: LatLng, wind: WindHour): number {
  const distance = distanceKm(source, field)
  if (distance > EXPOSURE.maxDistanceKm) return 0

  // Bangladesh has one time zone (UTC+6), so the month is taken in local time.
  const month = new Date(Date.parse(wind.time) + 6 * 3_600_000).getUTCMonth() + 1
  if (source.activeMonths?.length && !source.activeMonths.includes(month)) return 0

  const halfCone = (source.coneDeg ?? EXPOSURE.defaultConeDeg) / 2
  const plumeDirection = normaliseDeg(wind.fromDeg + 180)
  const offset = angleBetweenDeg(plumeDirection, bearingDeg(source, field))
  if (offset > halfCone) return 0

  const alignment = 1 - (offset / halfCone) * (1 - EXPOSURE.edgeAlignment)
  const dilution = Math.min(
    EXPOSURE.maxDilutionFactor,
    EXPOSURE.referenceWindKmh / Math.max(wind.speedKmh, EXPOSURE.minWindKmh),
  )
  return source.baseLoad * (1 / (1 + distance)) * dilution * alignment
}

/** Cumulative exposure of a field over the past `EXPOSURE.windowHours` hours. */
export function computeExposure(
  field: LatLng,
  sources: PollutionSource[],
  wind: WindHour[],
  now: Date,
  saturationDose: number = EXPOSURE.saturationDose,
): Exposure {
  const end = now.getTime()
  const start = end - EXPOSURE.windowHours * 3_600_000
  const past = wind
    .filter((w) => {
      const t = Date.parse(w.time)
      return t > start && t <= end
    })
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))

  const bySource = new Map<string, SourceDose>()
  const series = past.map((w) => {
    let dose = 0
    const sourceIds: string[] = []
    for (const s of sources) {
      const d = hourlyDose(s, field, w)
      if (d <= 0) continue
      dose += d
      sourceIds.push(s.id)
      const total = bySource.get(s.id) ?? { id: s.id, name: s.name, dose: 0, hoursDownwind: 0, distanceKm: distanceKm(s, field) }
      total.dose += d
      total.hoursDownwind += 1
      bySource.set(s.id, total)
    }
    return { time: w.time, dose, sourceIds }
  })

  const totalDose = series.reduce((sum, h) => sum + h.dose, 0)
  return {
    totalDose,
    level: Math.min(1, totalDose / saturationDose),
    sources: [...bySource.values()].sort((a, b) => b.dose - a.dose),
    series,
  }
}
