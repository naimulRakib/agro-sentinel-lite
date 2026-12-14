import { BIOTIC, type Contribution } from './thresholds'

export interface BioticInput {
  visionConfidence: number // 0 when the model named no disease
  canMimicPollution: boolean
  meanHumidity: number | null
  wetDays: number | null
  abioticScore: number
}

/** Evidence for a living pathogen: the photo model, supported by the week's weather. */
export function scoreBiotic(i: BioticInput) {
  const contributions: Contribution[] = []
  const vision = Math.min(1, Math.max(0, i.visionConfidence)) * BIOTIC.visionWeight
  if (vision === 0) return { score: 0, contributions, capped: false }
  contributions.push({ key: 'vision', label: 'Symptoms in the photo match a disease', points: vision })

  if (i.meanHumidity !== null && i.wetDays !== null) {
    const tier = [BIOTIC.strongWeather, BIOTIC.mildWeather].find((t) => i.meanHumidity! > t.humidity && i.wetDays! >= t.wetDays)
    if (tier) contributions.push({ key: 'weather', label: 'Humid, wet week favours disease', points: tier.bonus })
  }

  const raw = contributions.reduce((s, c) => s + c.points, 0)
  const capped = i.canMimicPollution && i.abioticScore > BIOTIC.mimicAbioticAbove && raw > BIOTIC.mimicCap
  return { score: Math.min(1, capped ? BIOTIC.mimicCap : raw), contributions, capped }
}
