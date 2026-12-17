/**
 * REBUILD-SPEC.md section 13 lists bugs fixed in the reference build. One test per bug that can occur in
 * this app, so none comes back. Not applicable here: 12 (row-level security reads; this app has no RLS,
 * and every count is filtered by the session user in code, checked by the smoke test) and 13 (no pest
 * level field). Bug 10 (unauthenticated export) is checked against the running app in scripts/smoke.mjs;
 * bug 11 (stale weather shown as current) is in weather-label.test.ts.
 */
import { describe, expect, it } from 'vitest'
import evaluation from '../../../data/evaluation.json'
import { computeExposure, hourlyDose, type PollutionSource } from '../exposure'
import { scoreBiotic } from '../biotic'
import { fuse } from '../fuse'
import { diagnose, type Evidence } from '../pipeline'
import { gaussianConcentration, REFERENCE_HOURLY } from '../plume'
import { scoreAbiotic } from '../signals'
import { EXPOSURE } from '../thresholds'
import { visionSchema } from '../../vision/schema'

const now = new Date('2026-12-16T06:00:00Z')
const field = { lat: 23.85, lng: 90.3 }
const south = (km: number): PollutionSource => ({ id: `s${km}`, name: 'kiln', lat: field.lat - km / 111, lng: field.lng, baseLoad: 1 })
const hour = (hoursAgo: number, speedKmh = 7.2) => ({ time: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(), speedKmh, fromDeg: 180, cloudPct: 100, shortwaveWm2: 0 })

const evidence: Evidence = {
  field, sources: [{ ...south(1), type: 'brick_kiln' }], weather: [], now,
  photo: { isRiceLeaf: true, usable: true, burnPattern: 0, disease: null },
  canalContaminated: false, soilPh: null, arsenicRisk: null, neighbourSameProblem: false, smokeSeen: false,
  waterColorChange: false, neighbourDrift: false, confirmedChemical30d: 0, confirmedMetal90d: 0,
}

describe('REBUILD-SPEC known bugs stay fixed', () => {
  it('1: earlier evidence on a plot is a person\'s finding, never the app\'s own score', () => {
    const none = scoreAbiotic({ plumeLevel: 0, burnPattern: 0, canalContaminated: false, smokeSeen: false, neighbourDrift: false, waterColorChange: false, neighbourSameProblem: false, confirmedChemical30d: 0 })
    const one = scoreAbiotic({ plumeLevel: 0, burnPattern: 0, canalContaminated: false, smokeSeen: false, neighbourDrift: false, waterColorChange: false, neighbourSameProblem: false, confirmedChemical30d: 1 })
    expect(one.score).toBeGreaterThan(none.score)
    expect(one.contributions.find((c) => c.points > 0)?.label).toBe('Smoke or chemical damage confirmed here before')
    // The pipeline's evidence has no field for past app scores at all.
    expect(Object.keys(evidence).filter((k) => /scan|score|history/i.test(k))).toEqual([])
  })

  it('1b: confirmed disease nearby supports a disease reading, and only an officer label counts', () => {
    const base = { canMimicPollution: false, meanHumidity: null, wetDays: null, abioticScore: 0 }
    expect(scoreBiotic({ ...base, visionConfidence: 0.5 }).score).toBeCloseTo(0.35)
    expect(scoreBiotic({ ...base, visionConfidence: 0.5, confirmedNearby: 1 }).score).toBeCloseTo(0.4)
    expect(scoreBiotic({ ...base, visionConfidence: 0.5, confirmedNearby: 9 }).score).toBeCloseTo(0.5) // at most +0.15
    expect(scoreBiotic({ ...base, visionConfidence: 0, confirmedNearby: 9 }).score).toBe(0) // never a reason on its own
  })

  it('2: forecast and same-hour weather never count as past exposure', () => {
    const future = computeExposure(field, [south(1)], [hour(0), hour(-1), hour(-24)], now)
    expect(future.totalDose).toBe(0)
    expect(computeExposure(field, [south(1)], [hour(1)], now).totalDose).toBeGreaterThan(0)
  })

  it('3: wind in km/h is converted to m/s before the plume formula', () => {
    expect(hourlyDose(south(1), field, hour(1, 7.2))).toBeCloseTo(gaussianConcentration(1000, 0, 2, ['D']) / REFERENCE_HOURLY, 2)
  })

  it('4: exposure is a dose, not a count of hours', () => {
    const near = computeExposure(field, [south(1)], [hour(1)], now)
    const far = computeExposure(field, [south(12)], [hour(1), hour(2), hour(3)], now)
    expect(far.sources[0]?.hoursDownwind ?? 0).toBeLessThanOrEqual(3)
    expect(near.totalDose).toBeGreaterThan(far.totalDose)
  })

  it('5: metal evidence does not raise the smoke or chemical score', () => {
    const plain = diagnose(evidence).verdict.detection_scores.abiotic
    const metal = diagnose({ ...evidence, waterTest: 'over', arsenicRisk: 'high', confirmedMetal90d: 3 }).verdict.detection_scores.abiotic
    expect(metal).toEqual(plain)
  })

  it('6: an undecided scan is saved as "not sure", never as a disease', () => {
    const none = { score: 0.1, contributions: [] }
    const v = fuse({ image: { isRiceLeaf: true, usable: true }, biotic: none, abiotic: none, metal: { ...none, severity: 'low' }, plumeLevel: 0, visionConfidence: 0.9 })
    expect(v.primary_cause).toBe('unknown')
    expect(v.final_diagnosis).toBe('নিশ্চিত নই')
  })

  it('7: the photo model\'s answer is validated, and unknown values are dropped', () => {
    expect(visionSchema.safeParse({ is_rice_leaf: true, usable: true, burn_pattern: 3, candidates: [] }).success).toBe(false)
    expect(visionSchema.safeParse({ is_rice_leaf: 'yes', usable: true, burn_pattern: 0, candidates: [] }).success).toBe(false)
    const r = visionSchema.parse({ is_rice_leaf: true, usable: true, burn_pattern: 0.2, candidates: [], lesion_margin: 'made_up' })
    expect(r.lesion_margin).toBeUndefined()
  })

  it('8: distance filters run: a source beyond range adds nothing', () => {
    expect(hourlyDose(south(EXPOSURE.maxDistanceKm + 1), field, hour(1))).toBe(0)
  })

  it('9: the headline photo accuracy is computed from per-case counts, not typed in', () => {
    const correct = evaluation.matrix.reduce((sum, row) => sum + (row.counts[evaluation.columns.indexOf(row.truth)] ?? 0), 0)
    const cases = evaluation.matrix.reduce((sum, row) => sum + row.counts.reduce((a, b) => a + b, 0), 0)
    expect(correct).toBe(evaluation.correct)
    expect(cases).toBe(evaluation.total) // photos the model failed on are in the matrix as not answered
    expect(evaluation.accuracyOverall).toBeCloseTo(evaluation.correct / evaluation.total, 6)
  })
})
