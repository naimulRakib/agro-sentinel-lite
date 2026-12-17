import { describe, expect, it } from 'vitest'
import { engineText } from '../../i18n/engine'
import { scoreBiotic } from '../biotic'
import { fuse } from '../fuse'
import { scoreMetal } from '../metal'
import { secondOpinion, type OddsInput, type PhotoFeatures } from '../secondOpinion'
import { scoreAbiotic } from '../signals'
import { spraySafeWindow } from '../spraySafe'

const translated = (english: string) => expect(engineText('bn', english), `no Bangla for: ${english}`).not.toBe(english)

describe('Bangla for engine phrases', () => {
  it('leaves English and unknown phrases alone', () => {
    expect(engineText('en', 'Too windy')).toBe('Too windy')
    expect(engineText('bn', 'something new')).toBe('something new')
    expect(engineText('bn', 'Smoke exposure index 42 of 100')).toContain('৪২')
  })

  it('covers every evidence row', () => {
    const abiotic = scoreAbiotic({ plumeLevel: 1, burnPattern: 1, canalContaminated: true, smokeSeen: true, smokeFrequency: 'daily', smokeNear: true, waterOdour: true, fishKill: true, tipYellowing: true, neighbourDrift: true, waterColorChange: true, neighbourSameProblem: true, confirmedChemical30d: 9 })
    const metals = (['over', 'watch', null] as const).map((waterTest) => scoreMetal({ arsenicRisk: 'high', canalContaminated: true, soilPh: 4, confirmedMetal90d: 3, waterColorChange: true, fishKill: true, arsenicReportedUnsafe: true, interveinalYellowing: true, waterTest, nearbySources: [{ type: 'tannery', distanceKm: 1 }] }))
    const biotic = scoreBiotic({ visionConfidence: 0.9, canMimicPollution: false, meanHumidity: 95, wetDays: 6, abioticScore: 0, confirmedNearby: 2 })
    for (const row of [abiotic, biotic, ...metals].flatMap((r) => r.contributions)) translated(row.label)
  })

  it('covers every safety rule and reason for "not sure"', () => {
    const none = { score: 0, contributions: [] }
    const base = { image: { isRiceLeaf: true, usable: true }, biotic: none, abiotic: none, metal: { ...none, severity: 'low' as const }, plumeLevel: 0, visionConfidence: 0 }
    const verdicts = [
      fuse({ ...base, image: { isRiceLeaf: null, usable: true } }),
      fuse({ ...base, image: { isRiceLeaf: false, usable: true } }),
      fuse({ ...base, image: { isRiceLeaf: true, usable: false } }),
      fuse(base),
      fuse({ ...base, biotic: { score: 0.6, contributions: [] }, metal: { score: 0.6, contributions: [], severity: 'high' } }),
      fuse({ ...base, abiotic: { score: 0.9, contributions: [] }, metal: { score: 0.9, contributions: [], severity: 'critical' }, plumeLevel: 1 }),
      fuse({ ...base, biotic: { score: 0.9, contributions: [] }, metal: { score: 0.6, contributions: [], severity: 'high' } }),
    ]
    for (const v of verdicts) {
      if (v.abstain_reason) translated(v.abstain_reason)
      v.trace.overrides.forEach(translated)
    }
  })

  it('covers the second opinion', () => {
    const margins = ['defined_with_halo', 'defined_no_halo', 'sharp_bleached', 'diffuse'] as const
    const inputs: OddsInput[] = [true, false].flatMap((yes) => margins.map((lesion_margin) => {
      const features: PhotoFeatures = { signs_present: yes, lesion_margin, tip_or_margin_burn: yes, interveinal_chlorosis: yes, multi_species_damage_visible: yes }
      return { features, exposure: 0, meanHumidity: null, wetDays: null, waterTest: null, arsenicRisk: null, canalContaminated: false }
    }))
    const quiet = { features: null, exposure: 0, meanHumidity: null, wetDays: null, waterTest: null, arsenicRisk: null, canalContaminated: false }
    inputs.push(quiet, { ...quiet, exposure: 1 }, { ...quiet, meanHumidity: 95, wetDays: 5 }, { ...quiet, waterTest: 'over' }, { ...quiet, waterTest: 'watch' }, { ...quiet, arsenicRisk: 'high' }, { ...quiet, arsenicRisk: 'medium' }, { ...quiet, canalContaminated: true }, { ...quiet, suddenOnset: true, spreading: true }, { ...quiet, suddenOnset: false, spreading: false })
    for (const opinion of inputs.map(secondOpinion)) {
      opinion.drivers.forEach((d) => translated(d.label))
      translated(opinion.confirm)
    }
  })

  it('covers the spray window reasons', () => {
    const now = new Date('2026-12-16T03:00:00Z')
    const hour = { time: '2026-12-16T04:00:00Z', speedKmh: 3, precipitationMm: 0 }
    const reasons = [
      spraySafeWindow([hour], now, null, true), spraySafeWindow([hour], now, now, false),
      spraySafeWindow([{ ...hour, speedKmh: 40 }], now, null, false), spraySafeWindow([{ ...hour, precipitationMm: 50 }], now, null, false),
    ].map((w) => w[0].reason!)
    reasons.forEach(translated)
  })
})
