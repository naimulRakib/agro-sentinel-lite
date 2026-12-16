/**
 * What nearby farmers chose to share. Only counts, signs, rough distance and age leave this file:
 * never a name, a plot, a coordinate or a product.
 */
import { distanceKm, type LatLng } from './geo'
import { NEIGHBOURS, SPRAY } from './thresholds'

export interface SharedSpray extends LatLng { at: Date }
export interface WaterSighting extends LatLng { at: Date; source: string; colour: boolean; odour: boolean; fishKill: boolean }
export interface WaterSignal { source: string; reports: number; colour: boolean; odour: boolean; fishKill: boolean; withinKm: number; latest: Date }

export function neighbourSignals(plot: LatLng, sprays: SharedSpray[], sightings: WaterSighting[], now: Date) {
  const ageHours = (at: Date) => (now.getTime() - at.getTime()) / 3_600_000

  const near = sprays
    .filter((s) => ageHours(s.at) >= 0 && ageHours(s.at) <= SPRAY.driftHours && distanceKm(plot, s) <= SPRAY.driftRadiusKm)
    .map((s) => ageHours(s.at))
  const spray = near.length ? { hoursAgo: Math.floor(Math.min(...near)) } : null

  const bySource = new Map<string, WaterSignal>()
  for (const w of sightings) {
    const km = distanceKm(plot, w)
    if (ageHours(w.at) < 0 || ageHours(w.at) > NEIGHBOURS.waterDays * 24 || km > NEIGHBOURS.waterKm) continue
    const s = bySource.get(w.source) ?? { source: w.source, reports: 0, colour: false, odour: false, fishKill: false, withinKm: 1, latest: w.at }
    s.reports++
    s.colour ||= w.colour
    s.odour ||= w.odour
    s.fishKill ||= w.fishKill
    // Whole kilometres, rounded up, so the reporter cannot be located from it.
    s.withinKm = Math.max(s.withinKm, Math.ceil(km))
    if (w.at > s.latest) s.latest = w.at
    bySource.set(w.source, s)
  }
  const water = [...bySource.values()].sort((a, b) => Number(b.fishKill) - Number(a.fishKill) || b.reports - a.reports)

  return { spray, water }
}
