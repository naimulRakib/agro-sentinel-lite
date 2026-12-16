import { angleBetweenDeg, bearingDeg, distanceKm, normaliseDeg, type LatLng } from './geo'
import { exposureIndex, gaussianConcentration, PLUME, REFERENCE_HOURLY, stabilityClass } from './plume'
import { EXPOSURE } from './thresholds'

/** 'gaussian' is the model in use; 'cone' is the earlier heuristic, kept only for comparison. */
export type PlumeModel = 'gaussian' | 'cone'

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
  /** Total cloud cover, %, and shortwave radiation, W/m², for the stability class. Optional. */
  cloudPct?: number | null
  shortwaveWm2?: number | null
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
  model: PlumeModel
  /** Hours where sunshine data was missing, so neutral air (class D) was assumed. */
  assumedNeutralHours: number
}

/**
 * Dose one source delivers to the field during one hour of wind. 0 if the field is not downwind.
 * Gaussian doses are in reference hours (1 = one hour at 1 km straight downwind, 2 m/s, neutral air).
 */
export function hourlyDose(source: PollutionSource, field: LatLng, wind: WindHour, model: PlumeModel = 'gaussian'): number {
  const distance = distanceKm(source, field)
  if (distance > EXPOSURE.maxDistanceKm) return 0

  // Bangladesh has one time zone (UTC+6), so the month is taken in local time.
  const month = new Date(Date.parse(wind.time) + 6 * 3_600_000).getUTCMonth() + 1
  if (source.activeMonths?.length && !source.activeMonths.includes(month)) return 0

  const plumeDirection = normaliseDeg(wind.fromDeg + 180)
  const offset = angleBetweenDeg(plumeDirection, bearingDeg(source, field))

  if (model === 'gaussian') {
    const metres = distance * 1000
    const x = metres * Math.cos((offset * Math.PI) / 180) // downwind
    const y = metres * Math.sin((offset * Math.PI) / 180) // crosswind
    const windMs = wind.speedKmh / 3.6
    if (x <= 0 || x / Math.max(PLUME.minWindMs, windMs) > PLUME.maxTravelSeconds) return 0
    const { classes } = stabilityClass({ windMs, shortwaveWm2: wind.shortwaveWm2, cloudPct: wind.cloudPct })
    return (source.baseLoad * gaussianConcentration(x, y, windMs, classes)) / REFERENCE_HOURLY
  }

  const halfCone = (source.coneDeg ?? EXPOSURE.defaultConeDeg) / 2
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
  model: PlumeModel = 'gaussian',
): Exposure {
  const end = now.getTime()
  const start = end - EXPOSURE.windowHours * 3_600_000
  const past = wind
    .filter((w) => {
      const t = Date.parse(w.time)
      return t >= start && t < end // the 168 hours strictly before the scan: no forecast or same-hour data
    })
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))

  const bySource = new Map<string, SourceDose>()
  const series = past.map((w) => {
    let dose = 0
    const sourceIds: string[] = []
    for (const s of sources) {
      const d = hourlyDose(s, field, w, model)
      if (d <= 0) continue
      dose += d
      // A Gaussian plume has a faint tail everywhere downwind; only a meaningful share counts as "exposed".
      const exposed = model === 'cone' || d >= PLUME.exposedShare
      if (exposed) sourceIds.push(s.id)
      const total = bySource.get(s.id) ?? { id: s.id, name: s.name, dose: 0, hoursDownwind: 0, distanceKm: distanceKm(s, field) }
      total.dose += d
      if (exposed) total.hoursDownwind += 1
      bySource.set(s.id, total)
    }
    return { time: w.time, dose, sourceIds }
  })

  const totalDose = series.reduce((sum, h) => sum + h.dose, 0)
  return {
    totalDose,
    level: model === 'gaussian' ? exposureIndex(totalDose) : Math.min(1, totalDose / saturationDose),
    sources: [...bySource.values()].filter((s) => s.hoursDownwind > 0).sort((a, b) => b.dose - a.dose),
    series,
    model,
    assumedNeutralHours: model === 'gaussian' ? past.filter((w) => w.shortwaveWm2 == null).length : 0,
  }
}
