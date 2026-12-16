import { describe, expect, it } from 'vitest'
import { districtSummary, type AreaScan } from '../districts'

const NOW = new Date('2026-12-16T06:00:00Z')
const scan = (district: string, cause: string, daysAgo: number, sprayBlocked = false): AreaScan =>
  ({ district, cause, sprayBlocked, at: new Date(NOW.getTime() - daysAgo * 86_400_000) })

describe('district summary', () => {
  it('is empty without scans', () => {
    expect(districtSummary([], NOW)).toEqual([])
  })
  it('counts causes, blocked sprays and the two latest weeks per district', () => {
    const [gazipur] = districtSummary([
      scan('Gazipur', 'abiotic', 1, true), scan('Gazipur', 'abiotic', 2, true), scan('Gazipur', 'biotic', 9), scan('Gazipur', 'unknown', 20),
    ], NOW)
    expect(gazipur).toMatchObject({
      district: 'Gazipur', scans: 4, sprayBlocked: 2, thisWeek: 2, lastWeek: 1, leading: 'abiotic',
      byCause: { biotic: 1, abiotic: 2, heavy_metal: 0, unknown: 1 },
    })
  })
  it('names no leading cause on a tie or when every scan was unsure', () => {
    expect(districtSummary([scan('Dhaka', 'biotic', 1), scan('Dhaka', 'abiotic', 1)], NOW)[0].leading).toBeNull()
    expect(districtSummary([scan('Dhaka', 'unknown', 1)], NOW)[0].leading).toBeNull()
  })
  it('treats an unexpected cause as unsure and sorts busiest district first', () => {
    const rows = districtSummary([scan('Dhaka', 'weird', 1), scan('Gazipur', 'biotic', 1), scan('Gazipur', 'biotic', 2)], NOW)
    expect(rows.map((r) => r.district)).toEqual(['Gazipur', 'Dhaka'])
    expect(rows[1].byCause.unknown).toBe(1)
  })
  it('ignores a scan dated in the future when counting weeks', () => {
    expect(districtSummary([scan('Dhaka', 'biotic', -1)], NOW)[0]).toMatchObject({ thisWeek: 0, lastWeek: 0, scans: 1 })
  })
})
