import { describe, expect, it } from 'vitest'
import { PRIORS, secondOpinion, type OddsInput } from '../secondOpinion'

const none: OddsInput = { features: null, exposure: 0, meanHumidity: null, wetDays: null, waterTest: null, arsenicRisk: null, canalContaminated: false }

describe('second opinion by evidence odds', () => {
  it('is uncertain with no evidence and returns the priors', () => {
    const o = secondOpinion(none)
    expect(o.decision).toBe('uncertain')
    expect(o.channels).toBe(0)
    expect(o.posterior.disease).toBeCloseTo(PRIORS[0], 12)
  })
  it('leans to disease with spores, a halo and a humid week', () => {
    const o = secondOpinion({ ...none, features: { signs_present: true, lesion_margin: 'defined_with_halo' }, meanHumidity: 90, wetDays: 4 })
    expect(o.decision).toBe('disease')
    expect(o.drivers[0].favours).toBe('disease')
  })
  it('leans to chemical with burnt tips, damaged weeds and smoke', () => {
    const o = secondOpinion({ ...none, features: { signs_present: false, tip_or_margin_burn: true, multi_species_damage_visible: true }, exposure: 0.8 })
    expect(o.decision).toBe('chemical')
  })
  it('leans to metal with interveinal yellowing and a failed water test', () => {
    const o = secondOpinion({ ...none, features: { interveinal_chlorosis: true, lesion_margin: 'diffuse' }, waterTest: 'over' })
    expect(o.decision).toBe('metal')
  })
  it('has no smoke effect at exposure 0 and grows with exposure', () => {
    const low = secondOpinion({ ...none, exposure: 0.1 }).posterior.chemical
    const high = secondOpinion({ ...none, exposure: 0.9 }).posterior.chemical
    expect(high).toBeGreaterThan(low)
    expect(low).toBeGreaterThan(PRIORS[1])
  })
  it('stays uncertain when evidence pulls both ways', () => {
    const o = secondOpinion({ ...none, features: { signs_present: true, tip_or_margin_burn: true, multi_species_damage_visible: true } })
    expect(o.decision).toBe('uncertain')
    expect(o.confirm).toContain('Do not spray')
  })
  it('gives probabilities that sum to 1', () => {
    const p = secondOpinion({ ...none, exposure: 0.5, waterTest: 'watch', arsenicRisk: 'high', canalContaminated: true }).posterior
    expect(p.disease + p.chemical + p.metal).toBeCloseTo(1, 12)
  })

  it('reads how fast the damage came and whether it spreads', () => {
    const fast = secondOpinion({ ...none, suddenOnset: true, spreading: false }).posterior
    const slow = secondOpinion({ ...none, suddenOnset: false, spreading: true }).posterior
    expect(fast.chemical).toBeGreaterThan(secondOpinion(none).posterior.chemical)
    expect(slow.disease).toBeGreaterThan(secondOpinion(none).posterior.disease)
    expect(secondOpinion({ ...none, suddenOnset: null }).channels).toBe(0)
  })
})
