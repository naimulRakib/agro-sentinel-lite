import 'server-only'
import { z } from 'zod'
import type { WeatherHour } from '../engine/pipeline'
import { db } from '../db'

const FRESH_MS = 2 * 3_600_000
const STALE_LIMIT_MS = 12 * 3_600_000
const num = z.array(z.number().nullable())
const responseSchema = z.object({
  hourly: z.object({
    time: z.array(z.string()), temperature_2m: num, relative_humidity_2m: num,
    precipitation: num, wind_speed_10m: num, wind_direction_10m: num,
    // Added later: older cached rows lack them, and the plume then assumes neutral air.
    cloud_cover: num.optional(), shortwave_radiation: num.optional(),
  }),
})

export interface Weather {
  hours: WeatherHour[] // past 7 days and the forecast
  fetchedAt: Date | null // null when no weather is available
}

function parse(json: unknown): WeatherHour[] {
  const h = responseSchema.parse(json).hourly
  return h.time.flatMap((time, i) => {
    const speed = h.wind_speed_10m[i], from = h.wind_direction_10m[i]
    const temp = h.temperature_2m[i], humidity = h.relative_humidity_2m[i], rain = h.precipitation[i]
    if (speed == null || from == null || temp == null || humidity == null || rain == null) return [] // never fill gaps with zeros
    return [{ time: `${time}Z`, speedKmh: speed, fromDeg: from, temperatureC: temp, humidity, precipitationMm: rain, cloudPct: h.cloud_cover?.[i] ?? null, shortwaveWm2: h.shortwave_radiation?.[i] ?? null }]
  })
}

/** Weather for a location, cached per ~5 km cell. Only the rounded cell is sent to Open-Meteo. */
export async function getWeather(lat: number, lng: number): Promise<Weather> {
  const cellLat = (Math.round(lat * 20) / 20).toFixed(2)
  const cellLng = (Math.round(lng * 20) / 20).toFixed(2)
  const gridCell = `${cellLat},${cellLng}`
  const cached = await db.weatherCache.findUnique({ where: { gridCell } })
  const age = cached ? Date.now() - cached.fetchedAt.getTime() : Infinity
  if (cached && age < FRESH_MS) return { hours: parse(cached.hourlyJson), fetchedAt: cached.fetchedAt }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${cellLat}&longitude=${cellLng}&past_days=7&forecast_days=4&timezone=GMT`
      + '&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m,cloud_cover,shortwave_radiation'
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) })
    if (!response.ok) throw new Error(`Open-Meteo ${response.status}`)
    const json = await response.json()
    const hours = parse(json)
    const fetchedAt = new Date()
    await db.weatherCache.upsert({ where: { gridCell }, update: { fetchedAt, hourlyJson: json }, create: { gridCell, fetchedAt, hourlyJson: json } })
    return { hours, fetchedAt }
  } catch (error) {
    console.error('weather fetch failed:', error)
    if (cached && age < STALE_LIMIT_MS) return { hours: parse(cached.hourlyJson), fetchedAt: cached.fetchedAt }
    return { hours: [], fetchedAt: null }
  }
}
