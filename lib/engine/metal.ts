import { METAL, type Contribution } from './thresholds'
import type { Status } from './waterTest'

export interface MetalInput {
  arsenicRisk: 'low' | 'medium' | 'high' | null
  canalContaminated: boolean
  soilPh: number | null
  confirmedMetal90d: number
  waterColorChange: boolean
  nearbySources: { type: string; distanceKm: number }[]
  /** Latest lab result for the plot's irrigation water, if any. */
  waterTest?: Status | null
  fishKill?: boolean
  /** The farmer says a test of the water showed arsenic. Ignored when a lab result is on file. */
  arsenicReportedUnsafe?: boolean
  interveinalYellowing?: boolean
}

export type Severity = 'low' | 'moderate' | 'high' | 'critical'

/** Layered evidence for heavy-metal stress. Only a soil or water test can confirm it. */
export function scoreMetal(i: MetalInput) {
  const near = i.nearbySources.filter((s) => s.distanceKm <= METAL.sourceRadiusKm)
  const industry = near.some((s) => s.type === 'tannery' || s.type === 'dyeing')
    ? METAL.tanneryOrDyeing
    : near.length ? METAL.otherSource : 0

  const rows: Contribution[] = [
    { key: 'zone', label: 'District arsenic category', points: i.arsenicRisk ? METAL.arsenic[i.arsenicRisk] : 0 },
    { key: 'canal', label: 'Irrigation canal marked contaminated', points: i.canalContaminated ? METAL.contaminatedCanal : 0 },
    { key: 'ph', label: 'Acidic soil', points: i.soilPh !== null && i.soilPh < METAL.lowPhBelow ? METAL.lowPh : 0 },
    { key: 'lab', label: i.waterTest === 'over' ? 'Lab test: irrigation water above the FAO limit' : 'Lab test: irrigation water near the arsenic level that can harm rice', points: i.waterTest === 'over' ? METAL.waterOverLimit : i.waterTest === 'watch' ? METAL.waterNearLimit : 0 },
    { key: 'confirmed', label: 'Metal damage confirmed here before', points: Math.min(METAL.confirmedMax, i.confirmedMetal90d * METAL.confirmedPerFinding) },
    { key: 'water', label: 'Water colour changed', points: i.waterColorChange ? METAL.waterColorChange : 0 },
    { key: 'fish', label: 'Fish died nearby', points: i.fishKill ? METAL.fishKill : 0 },
    { key: 'told', label: 'You reported a water test with arsenic', points: i.arsenicReportedUnsafe && !i.waterTest ? METAL.arsenicReportedUnsafe : 0 },
    { key: 'veins', label: 'Yellowing between the veins', points: i.interveinalYellowing ? METAL.interveinalYellowing : 0 },
    { key: 'industry', label: 'Metal-using industry nearby', points: industry },
  ]
  const contributions = rows
    .filter((r) => r.points > 0)
    .map((r) => ({ ...r, points: r.points / 100 }))
    .sort((a, b) => b.points - a.points)
  const points = Math.min(100, rows.reduce((s, r) => s + r.points, 0))
  const { moderate, high, critical } = METAL.severity
  const severity: Severity = points >= critical ? 'critical' : points >= high ? 'high' : points >= moderate ? 'moderate' : 'low'
  return { score: points / 100, severity, contributions }
}
