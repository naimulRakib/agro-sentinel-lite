import { describe, expect, it } from 'vitest'
import { neighbourSignals, type WaterSighting } from '../neighbours'

const plot = { lat: 23.85, lng: 90.3 }
const now = new Date('2026-12-16T06:00:00Z')
const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000)
const north = (km: number) => ({ lat: plot.lat + km / 111, lng: plot.lng })
const sighting = (km: number, hours: number, more: Partial<WaterSighting> = {}): WaterSighting => ({ ...north(km), at: ago(hours), by: `farmer-${km}-${hours}`, source: 'canal', colour: true, odour: false, fishKill: false, ...more })

describe('what neighbours shared', () => {
  it('warns of a spray only when it is close and recent', () => {
    expect(neighbourSignals(plot, [{ ...north(0.3), at: ago(2.5) }], [], now).spray).toEqual({ hoursAgo: 2 })
    expect(neighbourSignals(plot, [{ ...north(1), at: ago(1) }], [], now).spray).toBeNull()
    expect(neighbourSignals(plot, [{ ...north(0.1), at: ago(7) }], [], now).spray).toBeNull()
  })
  it('groups water reports by source and drops far or old ones', () => {
    const { water } = neighbourSignals(plot, [], [sighting(0.4, 1), sighting(2.2, 30, { fishKill: true }), sighting(5, 1), sighting(0.1, 24 * 8)], now)
    expect(water).toHaveLength(1)
    expect(water[0]).toMatchObject({ source: 'canal', reports: 2, colour: true, fishKill: true, withinKm: 3 })
  })
  it('counts one farmer once, however many plots they report from', () => {
    const { water } = neighbourSignals(plot, [], [sighting(0.4, 1, { by: 'a' }), sighting(0.6, 2, { by: 'a' })], now)
    expect(water[0].reports).toBe(1)
  })
  it('shows only nearby, recent field reports, worst first', () => {
    const report = (km: number, days: number, severity: number) => ({ ...north(km), at: ago(days * 24 + 1), category: 'water', severity })
    const { field } = neighbourSignals(plot, [], [], now, [report(0.9, 1, 1), report(3.9, 3, 3), report(9, 1, 3), report(1, 20, 3)])
    expect(field.map((f) => [f.severity, f.withinKm, f.daysAgo])).toEqual([[3, 4, 3], [1, 1, 1]])
  })
  it('gives nothing that identifies anyone', () => {
    const signals = neighbourSignals(plot, [{ ...north(0.2), at: ago(1) }], [sighting(1, 1)], now)
    const text = JSON.stringify(signals)
    for (const key of ['lat', 'lng', 'farm', 'farmId', 'name', 'product']) expect(text).not.toContain(`"${key}":`)
  })
})
