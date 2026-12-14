import { describe, expect, it } from 'vitest'
import { angleBetweenDeg, bearingDeg, distanceKm, normaliseDeg } from '../geo'
import { computeExposure, hourlyDose, type PollutionSource, type WindHour } from '../exposure'
import { EXPOSURE } from '../thresholds'

const NOW = new Date('2026-12-14T12:00:00Z')
const field = { lat: 23.85, lng: 90.26 }
// About 1.1 km due south of the field.
const south: PollutionSource = { id: 's', name: 'Kiln south', lat: 23.84, lng: 90.26, baseLoad: 1, coneDeg: 45 }
const hour = (hoursAgo: number, fromDeg: number, speedKmh = 10): WindHour => ({
  time: new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString(),
  fromDeg,
  speedKmh,
})

describe('geometry', () => {
  it('normalises and compares angles across 0/360', () => {
    expect(normaliseDeg(-10)).toBe(350)
    expect(angleBetweenDeg(350, 10)).toBe(20)
    expect(angleBetweenDeg(10, 350)).toBe(20)
  })

  it('computes bearing and distance', () => {
    expect(bearingDeg(south, field)).toBeCloseTo(0, 1)
    expect(distanceKm(south, field)).toBeCloseTo(1.11, 2)
  })
})

describe('hourlyDose', () => {
  it('reaches the field only when it is downwind', () => {
    expect(hourlyDose(south, field, hour(1, 180))).toBeGreaterThan(0) // wind from the south
    expect(hourlyDose(south, field, hour(1, 0))).toBe(0) // wind from the north
    expect(hourlyDose(south, field, hour(1, 90))).toBe(0) // crosswind
  })

  it('is strongest on the centre line', () => {
    expect(hourlyDose(south, field, hour(1, 180))).toBeGreaterThan(hourlyDose(south, field, hour(1, 200)))
  })

  it('stays finite in calm wind', () => {
    const calm = hourlyDose(south, field, hour(1, 180, 0))
    expect(Number.isFinite(calm)).toBe(true)
    expect(calm).toBe(hourlyDose(south, field, hour(1, 180, EXPOSURE.minWindKmh)))
  })

  it('ignores sources that are too far or out of season', () => {
    expect(hourlyDose({ ...south, lat: 23.5 }, field, hour(1, 180))).toBe(0)
    expect(hourlyDose({ ...south, activeMonths: [1, 2] }, field, hour(1, 180))).toBe(0)
  })
})

describe('computeExposure', () => {
  it('counts only the past window, never the forecast', () => {
    const wind = [hour(-1, 180), hour(1, 180), hour(EXPOSURE.windowHours + 1, 180)]
    const result = computeExposure(field, [south], wind, NOW)
    expect(result.series).toHaveLength(1)
    expect(result.sources[0]).toMatchObject({ id: 's', hoursDownwind: 1 })
  })

  it('ranks sources and caps the level at 1', () => {
    const weak = { ...south, id: 'w', baseLoad: 0.2 }
    const wind = Array.from({ length: 168 }, (_, i) => hour(i, 180))
    const result = computeExposure(field, [weak, south], wind, NOW)
    expect(result.sources.map((s) => s.id)).toEqual(['s', 'w'])
    expect(result.level).toBe(1)
  })

  it('is zero with no sources', () => {
    expect(computeExposure(field, [], [hour(1, 180)], NOW)).toMatchObject({ totalDose: 0, level: 0, sources: [] })
  })
})
