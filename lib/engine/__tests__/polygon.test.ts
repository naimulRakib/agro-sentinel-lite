import { describe, expect, it } from 'vitest'
import { plumesNow, type MapSource } from '../plumesNow'
import { areaDecimals, areaM2, centre, type Point, decimalsToBigha } from '../polygon'

const d = 100 / 111_320 // about 100 m of latitude
const lng = 100 / (111_320 * Math.cos((23.8 * Math.PI) / 180))
const square: Point[] = [[23.8, 90.4], [23.8, 90.4 + lng], [23.8 + d, 90.4 + lng], [23.8 + d, 90.4]]

describe('plot boundary', () => {
  it('measures a 100 m square in either winding order', () => {
    expect(areaM2(square)).toBeGreaterThan(9950)
    expect(areaM2(square)).toBeLessThan(10050)
    expect(areaM2([...square].reverse())).toBeCloseTo(areaM2(square))
    expect(areaDecimals(square)).toBeCloseTo(247, 0)
  })
  it('is zero for fewer than three points', () => expect(areaM2(square.slice(0, 2))).toBe(0))
  it('finds the middle', () => expect(centre(square)[0]).toBeCloseTo(23.8 + d / 2, 6))
})

describe('plumes right now', () => {
  const field = { lat: 23.8, lng: 90.4 }
  const at = (id: string, lat: number, more: Partial<MapSource> = {}): MapSource => ({ id, name: id, type: 'other', lat, lng: 90.4, coneDeg: 45, activeMonths: [], ...more })
  const now = new Date('2026-12-16T06:00:00Z')

  it('reaches the plot only when the wind blows from the site to it', () => {
    const south = at('south', 23.79)
    expect(plumesNow(field, [south], 180, now)[0].reaches).toBe(true) // wind from the south
    expect(plumesNow(field, [south], 0, now)[0].reaches).toBe(false)
  })
  it('drops sites out of season or too far, and lists reaching sites first', () => {
    const result = plumesNow(field, [at('far', 23.0), at('off', 23.79, { activeMonths: [6] }), at('north', 23.801), at('south', 23.75)], 180, now)
    expect(result.map((s) => s.id)).toEqual(['south', 'north'])
  })
})

describe('bigha', () => {
  it('converts decimals to the standard 1338 m² bigha', () => {
    expect(decimalsToBigha(33)).toBeCloseTo(0.998, 3)
    expect(decimalsToBigha(0)).toBe(0)
    expect(decimalsToBigha(100)).toBeCloseTo(3.02, 2)
  })
})
