import { describe, expect, it } from 'vitest'
import knowledge from '../../../data/knowledge.json'
import { plotPlan } from '../../engine/plotPlan'
import { guardAnswer } from '../../agent/guard'
import { passage, search } from '../search'

describe('knowledge search', () => {
  it('finds passages in English and Bangla', () => {
    expect(search('does alternate wetting and drying reduce arsenic?')[0].id).toMatch(/^awd/)
    expect(search('নলকূপের পানিতে আর্সেনিক').map((p) => p.id)).toContain('awd-arsenic')
    expect(search('ট্যানারির কাছে মাটিতে ক্রোমিয়াম').map((p) => p.id)).toContain('tannery-soil')
    expect(search('ইটভাটার ধোঁয়া')[0].id).toBe('kiln-vegetation')
  })
  it('returns nothing for unrelated questions', () => {
    expect(search('cricket score today')).toEqual([])
  })
  it('every passage passes the answer guard, so quoting it is safe', () => {
    for (const e of knowledge.entries) expect(guardAnswer(e.text, false).violations).toEqual([])
  })
})

describe('plot plan', () => {
  const base = { irrigationSource: 'rain', canalContaminated: false, arsenicRisk: 'low' as const, soilPh: 6.5, exposureLevel: 0, nearestKm: {} }
  it('asks nothing of a clean, tested plot', () => {
    expect(plotPlan(base)).toEqual([])
  })
  it('puts contaminated water first and cites real passages', () => {
    const plan = plotPlan({ ...base, canalContaminated: true, soilPh: null, irrigationSource: 'tubewell', arsenicRisk: 'medium', nearestKm: { brick_kiln: 0.5 } })
    expect(plan.map((p) => p.id)).toEqual(['metal-test', 'arsenic-water', 'kiln-record', 'soil-test'])
    for (const id of plan.flatMap((p) => p.sources)) expect(passage(id)).toBeDefined()
  })
})
