import { describe, expect, it } from 'vitest'
import { SCENARIOS } from '../../demo/scenarios'
import { findClusters, type Sighting } from '../alerts'
import { buildReplay } from '../replay'

describe('replay', () => {
  it('marks the hours the kiln reached the field', () => {
    const e = SCENARIOS[0].evidence
    const r = buildReplay(e.field, e.sources, e.weather, e.now)
    expect(r.hours).toHaveLength(168)
    expect(r.hours.every((h) => h.sourceIds.includes('demo-kiln'))).toBe(true)
  })
})

describe('outbreak alerts', () => {
  const now = new Date('2026-12-14T00:00:00Z')
  const sighting = (over: Partial<Sighting> = {}): Sighting => ({ lat: 23.85, lng: 90.26, cause: 'biotic', district: 'Dhaka', at: now, ...over })
  it('needs five matching recent scans close together', () => {
    expect(findClusters(Array.from({ length: 5 }, () => sighting()), now)).toMatchObject([{ cause: 'biotic', count: 5 }])
    expect(findClusters(Array.from({ length: 4 }, () => sighting()), now)).toEqual([])
  })
  it('ignores old, distant, different or undecided scans', () => {
    const four = Array.from({ length: 4 }, () => sighting())
    for (const odd of [{ at: new Date('2026-12-01') }, { lat: 24.2 }, { cause: 'abiotic' }, { cause: 'unknown' }]) {
      expect(findClusters([...four, sighting(odd)], now)).toEqual([])
    }
  })
})
