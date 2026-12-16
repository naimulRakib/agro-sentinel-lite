import { describe, expect, it } from 'vitest'
import { plotPlan } from '../plotPlan'
import { summariseHistory, type HistoryScan } from '../history'

const NOW = new Date('2026-12-16T06:00:00Z')
const day = (n: number) => new Date(NOW.getTime() - n * 86_400_000)
const scan = (daysAgo: number, abiotic: number, extra: Partial<HistoryScan> = {}): HistoryScan => ({
  createdAt: day(daysAgo), primaryCause: abiotic >= 0.6 ? 'abiotic' : 'biotic', abioticScore: abiotic, metalScore: 0, abstained: false, ...extra,
})

describe('plot history', () => {
  it('handles a plot with no scans', () => {
    expect(summariseHistory([], NOW)).toEqual({ total: 0, answered: 0, byCause: {}, lastScanAt: null, trend: 'unknown', repeatedPattern: false })
  })
  it('needs more than one window of scans before it calls a trend', () => {
    expect(summariseHistory([scan(1, 0.9), scan(2, 0.8), scan(3, 0.7)], NOW).trend).toBe('unknown')
  })
  it('sees pressure rising, falling or steady, whatever order the scans arrive in', () => {
    const rising = [scan(1, 0.8), scan(2, 0.7), scan(3, 0.75), scan(10, 0.2), scan(11, 0.1), scan(12, 0.15)]
    expect(summariseHistory(rising, NOW).trend).toBe('rising')
    expect(summariseHistory([...rising].reverse(), NOW).trend).toBe('rising')
    const falling = [scan(1, 0.1), scan(2, 0.2), scan(3, 0.1), scan(10, 0.8), scan(11, 0.7), scan(12, 0.9)]
    expect(summariseHistory(falling, NOW).trend).toBe('falling')
    const steady = [scan(1, 0.5), scan(2, 0.5), scan(3, 0.5), scan(10, 0.52), scan(11, 0.48), scan(12, 0.5)]
    expect(summariseHistory(steady, NOW).trend).toBe('steady')
  })
  it('uses the larger of the smoke and metal scores', () => {
    const metal = (d: number, m: number) => scan(d, 0, { metalScore: m, primaryCause: 'heavy_metal' })
    expect(summariseHistory([metal(1, 0.9), metal(2, 0.9), metal(3, 0.9), scan(9, 0.1), scan(10, 0.1), scan(11, 0.1)], NOW).trend).toBe('rising')
  })
  it('ignores abstained scans when judging the trend but still counts them', () => {
    const h = summariseHistory([scan(1, 0.9, { abstained: true }), scan(2, 0.1), scan(3, 0.1), scan(4, 0.1), scan(9, 0.1)], NOW)
    expect(h.total).toBe(5)
    expect(h.answered).toBe(4)
    expect(h.trend).toBe('steady')
  })
  it('flags three smoke or metal results in 30 days, not older ones', () => {
    expect(summariseHistory([scan(1, 0.9), scan(5, 0.9), scan(20, 0.9)], NOW).repeatedPattern).toBe(true)
    expect(summariseHistory([scan(1, 0.9), scan(5, 0.9), scan(45, 0.9)], NOW).repeatedPattern).toBe(false)
    expect(summariseHistory([scan(1, 0.2), scan(2, 0.2), scan(3, 0.2)], NOW).repeatedPattern).toBe(false)
  })
  it('counts causes and reports the newest scan', () => {
    const h = summariseHistory([scan(5, 0.9), scan(1, 0.1), scan(2, 0.1)], NOW)
    expect(h.byCause).toEqual({ abiotic: 1, biotic: 2 })
    expect(h.lastScanAt).toEqual(day(1))
  })
})

describe('repeat pattern in the plan', () => {
  const facts = { irrigationSource: 'rain', canalContaminated: false, arsenicRisk: 'low' as const, soilPh: 6, exposureLevel: 0, nearestKm: {} }
  it('adds a record-keeping item only when the pattern repeats', () => {
    expect(plotPlan({ ...facts, repeatedPattern: true }).map((i) => i.id)).toContain('repeat-record')
    expect(plotPlan({ ...facts, repeatedPattern: false }).map((i) => i.id)).not.toContain('repeat-record')
  })
})

describe('tubewell water with no district arsenic record', () => {
  const facts = { irrigationSource: 'tubewell', canalContaminated: false, soilPh: 6, exposureLevel: 0, nearestKm: {} }
  it('suggests a water test instead of guessing a risk', () => {
    expect(plotPlan({ ...facts, arsenicRisk: null }).map((i) => i.id)).toContain('tubewell-test')
  })
  it('does not add it once a district category is known, or for other water sources', () => {
    expect(plotPlan({ ...facts, arsenicRisk: 'high' }).map((i) => i.id)).not.toContain('tubewell-test')
    expect(plotPlan({ ...facts, irrigationSource: 'rain', arsenicRisk: null }).map((i) => i.id)).not.toContain('tubewell-test')
  })
})
