import { describe, expect, it } from 'vitest'
import { describeMeasures, fieldReportSchema, parseMeasures } from '../fieldSchema'

describe('field report measurements', () => {
  it('keeps readings for the category, dropping blanks', () => {
    expect(parseMeasures('soil', { m_soilPh: '5.2', m_soilEc: '' })).toEqual({ soilPh: 5.2 })
    expect(parseMeasures('water', { m_waterColour: 'brown', m_fishKill: 'yes' })).toEqual({ waterColour: 'brown', fishKill: true })
    expect(parseMeasures('other', {})).toEqual({})
  })
  it('refuses a value out of range', () => {
    expect(parseMeasures('soil', { m_soilPh: '14' })).toBeNull()
    expect(parseMeasures('soil', { m_soilEc: '-1' })).toBeNull()
    expect(parseMeasures('crop_health', { m_plantsAffectedPct: '101' })).toBeNull()
    expect(parseMeasures('crop_health', { m_growthStage: 'harvested' })).toBeNull()
    expect(parseMeasures('smoke_air', { m_smokeFrom: 'up' })).toBeNull()
  })
  it('refuses a reading that does not belong to the category', () => {
    expect(parseMeasures('water', { m_soilPh: '6' })).toBeNull()
  })
  it('describes readings in either language', () => {
    expect(describeMeasures({ soilPh: 5.2, fishKill: true })).toBe('Soil pH 5.2 · Dead fish yes')
    expect(describeMeasures({ fishKill: false }, 1)).toBe('মরা মাছ না')
    expect(describeMeasures(null)).toBe('')
  })
  it('records how the position was found', () => {
    const base = { clientId: 'abcdefgh', category: 'soil', severity: '2', lat: '23.9', lng: '90.4' }
    expect(fieldReportSchema.parse(base).locatedBy).toBe('typed')
    expect(fieldReportSchema.parse({ ...base, locatedBy: 'map' }).locatedBy).toBe('map')
    expect(fieldReportSchema.safeParse({ ...base, locatedBy: 'satellite' }).success).toBe(false)
  })
})
