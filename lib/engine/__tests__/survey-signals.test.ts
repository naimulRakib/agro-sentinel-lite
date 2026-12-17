import { describe, expect, it } from 'vitest'
import { surveySchema } from '../../services/farmSchema'
import { scoreMetal, type MetalInput } from '../metal'
import { scoreAbiotic, type AbioticInput } from '../signals'

const abiotic: AbioticInput = { plumeLevel: 0, burnPattern: 0, canalContaminated: false, smokeSeen: false, neighbourDrift: false, waterColorChange: false, neighbourSameProblem: false, confirmedChemical30d: 0 }
const metal: MetalInput = { arsenicRisk: null, canalContaminated: false, soilPh: null, confirmedMetal90d: 0, waterColorChange: false, nearbySources: [] }

describe('weekly survey signals', () => {
  it('counts daily smoke more than smoke seen once, and nothing without smoke', () => {
    const once = scoreAbiotic({ ...abiotic, smokeSeen: true, smokeFrequency: 'once' }).score
    const daily = scoreAbiotic({ ...abiotic, smokeSeen: true, smokeFrequency: 'daily' }).score
    expect(daily).toBeGreaterThan(once)
    expect(scoreAbiotic({ ...abiotic, smokeNear: true, smokeFrequency: 'daily' }).score).toBe(0)
  })
  it('adds water smell, fish deaths and burning tips', () => {
    expect(scoreAbiotic({ ...abiotic, waterOdour: true, fishKill: true, tipYellowing: true }).score).toBeCloseTo(0.17)
  })
  it('raises the metal score for a reported failed test, unless a lab result exists', () => {
    expect(scoreMetal({ ...metal, arsenicReportedUnsafe: true }).score).toBeCloseTo(0.15)
    expect(scoreMetal({ ...metal, arsenicReportedUnsafe: true, waterTest: 'ok' }).score).toBe(0)
    expect(scoreMetal({ ...metal, interveinalYellowing: true, fishKill: true }).score).toBeCloseTo(0.15)
  })
})

describe('survey input', () => {
  it('accepts an old form with only the three tick boxes', () => {
    const parsed = surveySchema.parse({ farmId: 'x', smokeSeen: 'on' })
    expect(parsed).toMatchObject({ smokeSeen: true, fishKill: false, smokeFrequency: null, yellowing: null })
  })
  it('treats a blank select as no answer and rejects unknown values', () => {
    expect(surveySchema.parse({ farmId: 'x', arsenicTest: '' }).arsenicTest).toBeNull()
    expect(surveySchema.safeParse({ farmId: 'x', arsenicTest: 'maybe' }).success).toBe(false)
  })
})
