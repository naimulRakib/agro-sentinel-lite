import { secondOpinion, type PhotoFeatures } from './secondOpinion'
import { computeExposure, type PollutionSource, type WindHour } from './exposure'
import { scoreBiotic } from './biotic'
import { fuse } from './fuse'
import { distanceKm, type LatLng } from './geo'
import { scoreMetal, type MetalInput } from './metal'
import { scoreAbiotic } from './signals'
import { BIOTIC } from './thresholds'
import { dhakaDay } from './time'

export interface WeatherHour extends WindHour {
  temperatureC: number
  humidity: number
  precipitationMm: number
}

export interface Photo {
  isRiceLeaf: boolean | null
  usable: boolean
  burnPattern: number
  features?: PhotoFeatures | null
  disease: { nameBn: string; remedyBn: string; canMimicPollution: boolean; confidence: number } | null
}

export interface Evidence {
  field: LatLng
  sources: (PollutionSource & { type: string })[]
  weather: WeatherHour[] // empty when unavailable
  saturationDose?: number // depends on how dense the source list is
  now: Date
  photo: Photo
  canalContaminated: boolean
  soilPh: number | null
  arsenicRisk: MetalInput['arsenicRisk']
  neighbourSameProblem: boolean
  smokeSeen: boolean
  waterColorChange: boolean
  neighbourDrift: boolean
  confirmedChemical30d: number
  confirmedMetal90d: number
  waterTest?: MetalInput['waterTest']
  smokeFrequency?: 'once' | 'several' | 'daily' | null
  smokeNear?: boolean
  waterOdour?: boolean
  fishKill?: boolean
  arsenicReportedUnsafe?: boolean
  yellowing?: 'none' | 'tips' | 'between_veins' | null
  suddenOnset?: boolean | null
  spreading?: boolean | null
  /** Officer-confirmed disease cases within BIOTIC.confirmedNearby.km and .days. */
  confirmedDiseaseNearby?: number
}

/** Mean humidity and number of wet days over the past week, or nulls without data. */
export function weekWeather(weather: WeatherHour[], now: Date) {
  const past = weather.filter((h) => {
    const t = Date.parse(h.time)
    return t <= now.getTime() && t > now.getTime() - 168 * 3_600_000
  })
  if (!past.length) return { meanHumidity: null, wetDays: null }
  const rain = new Map<string, number>()
  for (const h of past) rain.set(dhakaDay(h.time), (rain.get(dhakaDay(h.time)) ?? 0) + h.precipitationMm)
  return {
    meanHumidity: past.reduce((s, h) => s + h.humidity, 0) / past.length,
    wetDays: [...rain.values()].filter((mm) => mm >= BIOTIC.wetDayMm).length,
  }
}

/** Evidence in, verdict out. No I/O, so every result can be reproduced and tested. */
export function diagnose(e: Evidence) {
  const exposure = computeExposure(e.field, e.sources, e.weather, e.now, e.saturationDose)
  const abiotic = scoreAbiotic({ ...e, plumeLevel: exposure.level, burnPattern: e.photo.burnPattern, tipYellowing: e.yellowing === 'tips' })
  const metal = scoreMetal({
    ...e,
    interveinalYellowing: e.yellowing === 'between_veins',
    nearbySources: e.sources.map((s) => ({ type: s.type, distanceKm: distanceKm(s, e.field) })),
  })
  const visionConfidence = e.photo.disease?.confidence ?? 0
  const week = weekWeather(e.weather, e.now)
  const biotic = scoreBiotic({
    ...week,
    visionConfidence,
    canMimicPollution: e.photo.disease?.canMimicPollution ?? false,
    abioticScore: abiotic.score,
    confirmedNearby: e.confirmedDiseaseNearby,
  })
  const verdict = fuse({
    image: e.photo, biotic, abiotic, metal, plumeLevel: exposure.level,
    visionConfidence,
  })
  // Shown beside the verdict, never used to make it.
  const second = secondOpinion({
    features: e.photo.features ?? null,
    exposure: exposure.level,
    meanHumidity: week.meanHumidity,
    wetDays: week.wetDays,
    waterTest: e.waterTest ?? null,
    arsenicRisk: e.arsenicRisk,
    canalContaminated: e.canalContaminated,
    suddenOnset: e.suddenOnset,
    spreading: e.spreading,
  })
  return { verdict, exposure, second }
}
