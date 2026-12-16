import { describe, expect, it } from 'vitest'
import { plotRisk, type PlotRiskInput } from '../plotRisk'
import { PLOT_RISK } from '../thresholds'

const clean: PlotRiskInput = { exposure: 0, nearestSourceKm: null, waterTest: 'ok', canalContaminated: false, waterReported: [], arsenicRisk: 'low', soilPh: 6.5, diseaseDays: 0, worstReport: 0 }

describe('plot risk indicator', () => {
  it('runs from 0 with clean evidence to 100 with everything bad', () => {
    expect(plotRisk(clean)).toMatchObject({ score: 0, level: 'low', unchecked: 0 })
    expect(plotRisk({ ...clean, exposure: 1, nearestSourceKm: 0.2, waterTest: 'over', arsenicRisk: 'high', diseaseDays: 7, worstReport: 3 })).toMatchObject({ score: 100, level: 'high' })
    expect(Object.values(PLOT_RISK.weights).reduce<number>((a, b) => a + b, 0)).toBe(100)
  })
  it('says what it could not check instead of counting it as safe', () => {
    const r = plotRisk({ ...clean, exposure: null, diseaseDays: null, arsenicRisk: null, soilPh: null })
    expect(r.unchecked).toBe(55)
    expect(r.factors.filter((f) => f.points === null).map((f) => f.id).sort()).toEqual(['smoke', 'soil', 'weather'])
  })
  it('lists the biggest factor first and scales distance', () => {
    const r = plotRisk({ ...clean, nearestSourceKm: 5.5, canalContaminated: true })
    expect(r.factors[0]).toMatchObject({ id: 'water', points: 14 })
    expect(r.factors[1]).toMatchObject({ id: 'sources', points: 8 })
  })
})
