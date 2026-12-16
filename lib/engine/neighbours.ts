/**
 * What nearby farmers chose to share. Only counts, signs, rough distance and age leave this file:
 * never a name, a plot, a coordinate or a product.
 */
import { distanceKm, type LatLng } from './geo'
import { NEIGHBOURS, SPRAY } from './thresholds'

export interface SharedSpray extends LatLng { at: Date }
export interface WaterSighting extends LatLng { at: Date; by: string; source: string; colour: boolean; odour: boolean; fishKill: boolean }
export interface ApprovedReport extends LatLng { at: Date; category: string; severity: number }
export interface WaterSignal { source: string; reports: number; colour: boolean; odour: boolean; fishKill: boolean; withinKm: number; latest: Date }

export function neighbourSignals(plot: LatLng, sprays: SharedSpray[], sightings: WaterSighting[], now: Date, approved: ApprovedReport[] = []) {
  const ageHours = (at: Date) => (now.getTime() - at.getTime()) / 3_600_000

  const near = sprays
    .filter((s) => ageHours(s.at) >= 0 && ageHours(s.at) <= SPRAY.driftHours && distanceKm(plot, s) <= SPRAY.driftRadiusKm)
    .map((s) => ageHours(s.at))
  const spray = near.length ? { hoursAgo: Math.floor(Math.min(...near)) } : null

  const bySource = new Map<string, WaterSignal>()
  const reporters = new Map<string, Set<string>>() // several plots of one farmer are one report
  for (const w of sightings) {
    const km = distanceKm(plot, w)
    if (ageHours(w.at) < 0 || ageHours(w.at) > NEIGHBOURS.waterDays * 24 || km > NEIGHBOURS.waterKm) continue
    const s = bySource.get(w.source) ?? { source: w.source, reports: 0, colour: false, odour: false, fishKill: false, withinKm: 1, latest: w.at }
    s.reports = (reporters.get(w.source) ?? reporters.set(w.source, new Set()).get(w.source)!).add(w.by).size
    s.colour ||= w.colour
    s.odour ||= w.odour
    s.fishKill ||= w.fishKill
    // Whole kilometres, rounded up, so the reporter cannot be located from it.
    s.withinKm = Math.max(s.withinKm, Math.ceil(km))
    if (w.at > s.latest) s.latest = w.at
    bySource.set(w.source, s)
  }
  const water = [...bySource.values()].sort((a, b) => Number(b.fishKill) - Number(a.fishKill) || b.reports - a.reports)

  // The most serious first, then the newest. The worker's note stays with staff.
  const field = approved
    .map((r) => ({ r, km: distanceKm(plot, r), days: Math.floor(ageHours(r.at) / 24) }))
    .filter((x) => x.km <= NEIGHBOURS.fieldKm && x.days >= 0 && x.days <= NEIGHBOURS.fieldDays)
    .sort((a, b) => b.r.severity - a.r.severity || a.days - b.days)
    .slice(0, NEIGHBOURS.fieldShown)
    .map(({ r, km, days }) => ({ category: r.category, severity: r.severity, at: r.at, daysAgo: days, withinKm: Math.max(1, Math.ceil(km)) }))

  return { spray, water, field }
}
