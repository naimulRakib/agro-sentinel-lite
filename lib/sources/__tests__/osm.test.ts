import { describe, expect, it } from 'vitest'
import { mergeSites, siteType } from '../osm'

const node = (id: number, lat: number, tags: Record<string, string>) => ({ type: 'node', id, lat, lon: 90.3, tags })

describe('OpenStreetMap sources', () => {
  it('classifies by tag', () => {
    expect(siteType({ man_made: 'kiln' })).toBe('brick_kiln')
    expect(siteType({ landuse: 'industrial', industrial: 'brickyard' })).toBe('brick_kiln')
    expect(siteType({ landuse: 'industrial', name: 'ABC Dyeing Ltd' })).toBe('dyeing')
    expect(siteType({ man_made: 'chimney' })).toBe('other')
  })
  it('merges a chimney into the brickyard beside it, keeping distant ones apart', () => {
    const sites = mergeSites([node(1, 23.8, { man_made: 'chimney' }), node(2, 23.801, { landuse: 'brickyard' }), node(3, 23.9, { man_made: 'chimney' })])
    expect(sites.map((s) => s.type)).toEqual(['brick_kiln', 'other'])
  })
})
