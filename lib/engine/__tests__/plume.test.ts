import { describe, expect, it } from 'vitest'
import { briggsSigma, exposureIndex, gaussianConcentration, REFERENCE_HOURLY, stabilityClass } from '../plume'

describe('stability class (Pasquill–Turner)', () => {
  it('reads the table for day and night', () => {
    expect(stabilityClass({ windMs: 1.5, shortwaveWm2: 700, cloudPct: 10 }).classes).toEqual(['A'])
    expect(stabilityClass({ windMs: 2.5, shortwaveWm2: 400, cloudPct: 10 }).classes).toEqual(['B'])
    expect(stabilityClass({ windMs: 4, shortwaveWm2: 400, cloudPct: 10 }).classes).toEqual(['B', 'C'])
    expect(stabilityClass({ windMs: 1, shortwaveWm2: 0, cloudPct: 10 }).classes).toEqual(['F'])
    expect(stabilityClass({ windMs: 1, shortwaveWm2: 0, cloudPct: 60 }).classes).toEqual(['E'])
    expect(stabilityClass({ windMs: 7, shortwaveWm2: 0, cloudPct: 0 }).classes).toEqual(['D'])
  })
  it('treats overcast as neutral and flags missing sunshine data', () => {
    expect(stabilityClass({ windMs: 1, shortwaveWm2: 700, cloudPct: 95 })).toEqual({ classes: ['D'], assumed: false })
    expect(stabilityClass({ windMs: 1 })).toEqual({ classes: ['D'], assumed: true })
  })
})

describe('Briggs sigmas', () => {
  it('match the open-country formulas at 1 km', () => {
    const d = briggsSigma('D', 1000)
    expect(d.sy).toBeCloseTo(80 / Math.sqrt(1.1), 6)
    expect(d.sz).toBeCloseTo(60 / Math.sqrt(2.5), 6)
  })
  it('spread more in unstable air than in stable air', () => {
    expect(briggsSigma('A', 2000).sz).toBeGreaterThan(briggsSigma('F', 2000).sz)
  })
})

describe('Gaussian plume', () => {
  it('is zero upwind', () => {
    expect(gaussianConcentration(-500, 0, 2, ['D'])).toBe(0)
  })
  it('falls with distance, crosswind offset and wind speed', () => {
    const base = gaussianConcentration(1000, 0, 2, ['D'])
    expect(gaussianConcentration(3000, 0, 2, ['D'])).toBeLessThan(base)
    expect(gaussianConcentration(1000, 200, 2, ['D'])).toBeLessThan(base)
    expect(gaussianConcentration(1000, 0, 4, ['D'])).toBeCloseTo(base / 2, 12)
  })
  it('has the reference hour as its unit', () => {
    expect(gaussianConcentration(1000, 0, 2, ['D']) / REFERENCE_HOURLY).toBeCloseTo(1, 12)
  })
  it('averages two classes', () => {
    const ab = gaussianConcentration(1000, 0, 2, ['A', 'B'])
    expect(ab).toBeLessThan(gaussianConcentration(1000, 0, 2, ['B']))
    expect(ab).toBeGreaterThan(gaussianConcentration(1000, 0, 2, ['A']))
  })
  it('maps dose to an index that saturates', () => {
    expect(exposureIndex(0)).toBe(0)
    expect(exposureIndex(24)).toBeCloseTo(1 - Math.exp(-1), 12)
    expect(exposureIndex(1e6)).toBeLessThanOrEqual(1)
  })
})
