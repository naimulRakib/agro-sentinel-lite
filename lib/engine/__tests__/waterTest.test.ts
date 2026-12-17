import { describe, expect, it } from 'vitest'
import { scoreMetal } from '../metal'
import { plotPlan } from '../plotPlan'
import { assessWater } from '../waterTest'

describe('irrigation water results', () => {
  it('compares each metal with the FAO limit and skips blanks', () => {
    const r = assessWater({ arsenic: 0.2, cadmium: 0.005, chromium: null })
    expect(r.overall).toBe('over')
    expect(r.metals.map((m) => [m.metal, m.status])).toEqual([['arsenic', 'over'], ['cadmium', 'ok']])
  })
  it('warns about arsenic below the limit, which FAO says can harm rice', () => {
    expect(assessWater({ arsenic: 0.07 }).overall).toBe('watch')
    expect(assessWater({ arsenic: 0.07, lead: 4 }).metals.find((m) => m.metal === 'lead')?.status).toBe('ok')
  })
  it('a value exactly at the limit is not over', () => {
    expect(assessWater({ cadmium: 0.01 }).overall).toBe('ok')
  })
  it('says nothing without a result', () => {
    expect(assessWater({}).overall).toBeNull()
  })
})

describe('what a result changes', () => {
  const base = { arsenicRisk: null, canalContaminated: false, soilPh: null, confirmedMetal90d: 0, waterColorChange: false, nearbySources: [] }
  it('an over-limit result raises the metal score; a clean one does not lower it', () => {
    expect(scoreMetal({ ...base, waterTest: 'over' }).score).toBe(0.4)
    expect(scoreMetal({ ...base, waterTest: 'ok' }).score).toBe(0)
    expect(scoreMetal({ ...base, canalContaminated: true, waterTest: 'ok' }).score).toBe(0.15)
  })
  it('puts the result first in the plan, citing FAO', () => {
    const plan = plotPlan({ irrigationSource: 'rain', canalContaminated: false, arsenicRisk: 'low', soilPh: 6, exposureLevel: 0, nearestKm: {}, waterTest: 'over' })
    expect(plan[0]).toMatchObject({ id: 'water-over', priority: 'high' })
    expect(plan[0].sources).toContain('fao-irrigation-limits')
  })
})
