import 'server-only'
import { db } from '../db'
import { neighbourSignals } from '../engine/neighbours'
import { NEIGHBOURS, SPRAY } from '../engine/thresholds'

/** Shared sprays and water reports from other people's plots near this one. */
export async function signalsNearPlot(userId: string, plot: { lat: number; lng: number }, now = new Date()) {
  const others = { userId: { not: userId } }
  const [sprays, sightings] = await Promise.all([
    db.sprayEvent.findMany({ where: { shared: true, farm: others, at: { gte: new Date(now.getTime() - SPRAY.driftHours * 3_600_000) } }, include: { farm: true } }),
    db.waterReport.findMany({ where: { farm: others, at: { gte: new Date(now.getTime() - NEIGHBOURS.waterDays * 86_400_000) } }, include: { farm: true } }),
  ])
  return neighbourSignals(
    plot,
    sprays.map((s) => ({ at: s.at, lat: s.farm.lat, lng: s.farm.lng })),
    sightings.map((w) => ({ at: w.at, source: w.source, colour: w.colour, odour: w.odour, fishKill: w.fishKill, lat: w.farm.lat, lng: w.farm.lng })),
    now,
  )
}
