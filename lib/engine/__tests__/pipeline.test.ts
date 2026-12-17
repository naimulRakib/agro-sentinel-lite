import { describe, expect, it } from 'vitest'
import { SCENARIOS } from '../../demo/scenarios'
import { fuse, type FuseInput } from '../fuse'
import { scoreMetal } from '../metal'
import { diagnose } from '../pipeline'
import { spraySafeWindow } from '../spraySafe'

const run = (id: string) => diagnose(SCENARIOS.find((s) => s.id === id)!.evidence).verdict

describe('demo scenarios (golden cases)', () => {
  it('kiln burn: pollution, spraying blocked', () => {
    expect(run('kiln')).toMatchObject({ primary_cause: 'abiotic', spray_suppressed: true })
  })
  it('humid blast: disease, spraying not blocked', () => {
    expect(run('blast')).toMatchObject({ primary_cause: 'biotic', spray_suppressed: false, confidence: 0.86 })
  })
  it('never names a disease or gives treatment for one', () => {
    const v = run('blast')
    expect(JSON.stringify(v)).not.toContain('ব্লাস্ট')
    expect(v.remedy_bn).toContain('কৃষি কর্মকর্তা')
  })
  it('mixed evidence: abstains', () => {
    expect(run('unclear')).toMatchObject({ primary_cause: 'unknown', secondary_cause: null })
  })
})

const none = { score: 0, contributions: [] }
const input = (over: Partial<FuseInput>): FuseInput => ({
  image: { isRiceLeaf: true, usable: true }, biotic: none, abiotic: none, metal: { ...none, severity: 'low' },
  plumeLevel: 0, visionConfidence: 0, ...over,
})

describe('safety rules', () => {
  it('abstains on a non-rice or unanalysed photo', () => {
    for (const isRiceLeaf of [false, null]) {
      expect(fuse(input({ image: { isRiceLeaf, usable: true }, biotic: { score: 0.7, contributions: [] } })).primary_cause).toBe('unknown')
    }
  })
  it('keeps spraying blocked even when abstaining', () => {
    const v = fuse(input({ image: { isRiceLeaf: null, usable: false }, plumeLevel: 0.8 }))
    expect(v).toMatchObject({ primary_cause: 'unknown', spray_suppressed: true })
  })
  it('keeps a visible disease beside critical metal risk, and still blocks spraying', () => {
    const v = fuse(input({ biotic: { score: 0.95, contributions: [] }, metal: { score: 0.76, severity: 'critical', contributions: [] } }))
    expect(v).toMatchObject({ primary_cause: 'biotic', secondary_cause: 'heavy_metal', spray_suppressed: true })
  })
  it('layers metal evidence into a severity', () => {
    const r = scoreMetal({ arsenicRisk: 'high', canalContaminated: true, soilPh: 5, confirmedMetal90d: 5, waterColorChange: true, nearbySources: [{ type: 'tannery', distanceKm: 2 }] })
    expect(r).toMatchObject({ score: 0.98, severity: 'critical' })
  })
})

describe('spray window', () => {
  const now = new Date('2026-12-14T00:00:00Z') // 06:00 in Dhaka
  const hours = Array.from({ length: 72 }, (_, i) => ({ time: new Date(now.getTime() + i * 3_600_000).toISOString(), speedKmh: 5, precipitationMm: 0 }))
  it('offers daylight hours only', () => {
    const w = spraySafeWindow(hours, now, null, false)
    expect(w).toHaveLength(24)
    expect(w.every((h) => h.safe)).toBe(true)
  })
  it('blocks after a recent spray or when suppressed', () => {
    expect(spraySafeWindow(hours, now, now, false).some((h) => h.safe)).toBe(false)
    expect(spraySafeWindow(hours, now, null, true).some((h) => h.safe)).toBe(false)
  })
})
