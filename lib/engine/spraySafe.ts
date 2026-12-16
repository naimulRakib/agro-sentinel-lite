import { SPRAY } from './thresholds'

export interface ForecastHour {
  time: string
  speedKmh: number
  precipitationMm: number
}

export interface SprayHour {
  time: string
  safe: boolean
  reason: string | null
}

/** Weather suitability for spraying over the next 48 daylight hours. It never recommends a chemical. */
export function spraySafeWindow(hours: ForecastHour[], now: Date, lastSprayAt: Date | null, suppressed: boolean): SprayHour[] {
  const sorted = [...hours].sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
  return sorted.flatMap((h) => {
    const t = Date.parse(h.time)
    if (t < now.getTime() || t >= now.getTime() + SPRAY.horizonHours * 3_600_000) return []
    const local = new Date(t + 6 * 3_600_000).getUTCHours()
    if (local < SPRAY.firstHour || local > SPRAY.lastHour) return []
    const rain = sorted
      .filter((o) => Date.parse(o.time) >= t && Date.parse(o.time) < t + 24 * 3_600_000)
      .reduce((s, o) => s + o.precipitationMm, 0)
    const reason = suppressed ? 'Pollution evidence: do not spray'
      : lastSprayAt && t - lastSprayAt.getTime() < SPRAY.reentryHours * 3_600_000 ? `Sprayed less than ${SPRAY.reentryHours} hours ago`
      : h.speedKmh >= SPRAY.maxWindKmh ? 'Too windy'
      : rain > SPRAY.maxRain24hMm ? 'Rain within 24 hours'
      : null
    return [{ time: h.time, safe: reason === null, reason }]
  })
}
