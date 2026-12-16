/** Per-district counts for the area dashboard. Pure, so the dealer view is tested without a database. */
export interface AreaScan {
  district: string
  cause: string
  sprayBlocked: boolean
  at: Date
}

export interface DistrictRow {
  district: string
  scans: number
  byCause: { biotic: number; abiotic: number; heavy_metal: number; unknown: number }
  sprayBlocked: number
  /** Scans in the last 7 days compared with the 7 days before. */
  thisWeek: number
  lastWeek: number
  /** The cause with the most scans, or null on a tie or when every scan was "not sure". */
  leading: 'biotic' | 'abiotic' | 'heavy_metal' | null
}

const DAY_MS = 86_400_000
const CAUSES = ['biotic', 'abiotic', 'heavy_metal'] as const

export function districtSummary(scans: AreaScan[], now: Date): DistrictRow[] {
  const rows = new Map<string, DistrictRow>()
  for (const s of scans) {
    const row = rows.get(s.district) ?? {
      district: s.district, scans: 0, byCause: { biotic: 0, abiotic: 0, heavy_metal: 0, unknown: 0 },
      sprayBlocked: 0, thisWeek: 0, lastWeek: 0, leading: null,
    }
    row.scans++
    const cause = (CAUSES as readonly string[]).includes(s.cause) ? (s.cause as (typeof CAUSES)[number]) : 'unknown'
    row.byCause[cause]++
    if (s.sprayBlocked) row.sprayBlocked++
    const age = now.getTime() - s.at.getTime()
    if (age >= 0 && age < 7 * DAY_MS) row.thisWeek++
    else if (age >= 7 * DAY_MS && age < 14 * DAY_MS) row.lastWeek++
    rows.set(s.district, row)
  }
  for (const row of rows.values()) {
    const top = Math.max(...CAUSES.map((c) => row.byCause[c]))
    const leaders = CAUSES.filter((c) => row.byCause[c] === top)
    row.leading = top > 0 && leaders.length === 1 ? leaders[0] : null
  }
  return [...rows.values()].sort((a, b) => b.scans - a.scans || a.district.localeCompare(b.district))
}
