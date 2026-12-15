import { DISEASE_WEATHER } from './thresholds'
import { dhakaDay } from './time'

export interface RiskHour {
  time: string
  temperatureC: number
  humidity: number
}

export type RiskDisease = keyof typeof DISEASE_WEATHER.bands

export interface DiseaseWeather {
  disease: RiskDisease
  /** Favourable days among the past 7, and among the next 3 in the forecast. */
  past: number
  ahead: number
}

export function diseaseWeather(hours: RiskHour[], now: Date): DiseaseWeather[] {
  const today = dhakaDay(now)
  const first = dhakaDay(now.getTime() - 7 * 86_400_000)
  const last = dhakaDay(now.getTime() + 3 * 86_400_000)
  return (Object.keys(DISEASE_WEATHER.bands) as RiskDisease[]).map((disease) => {
    const [min, max] = DISEASE_WEATHER.bands[disease]
    const perDay = new Map<string, number>()
    for (const h of hours) {
      if (h.humidity < DISEASE_WEATHER.humidPercent || h.temperatureC < min || h.temperatureC > max) continue
      const day = dhakaDay(h.time)
      perDay.set(day, (perDay.get(day) ?? 0) + 1)
    }
    const days = [...perDay].filter(([, n]) => n >= DISEASE_WEATHER.hoursForFavourableDay).map(([day]) => day)
    return {
      disease,
      past: days.filter((d) => d >= first && d < today).length,
      ahead: days.filter((d) => d > today && d <= last).length,
    }
  })
}
