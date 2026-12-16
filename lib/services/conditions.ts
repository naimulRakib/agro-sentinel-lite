import { db } from '../db'
import { PATTERN_DAYS, summariseHistory } from '../engine/history'
import { assessWater } from '../engine/waterTest'
import type { PlotFacts } from '../engine/plotPlan'
import { distanceKm } from '../engine/geo'
import { diseaseWeather } from '../engine/diseaseRisk'
import { computeExposure } from '../engine/exposure'
import type { WeatherHour } from '../engine/pipeline'
import { spraySafeWindow } from '../engine/spraySafe'
import { EXPOSURE, FUSE, SPRAY } from '../engine/thresholds'
import { getWeather } from '../weather/openMeteo'

/** What is going on around one plot right now. Shared by the dashboard and the assistant. */
export async function plotConditions(farm: { id: string; lat: number; lng: number }, now = new Date()) {
  const [weather, factories, lastSpray, lastScan] = await Promise.all([
    getWeather(farm.lat, farm.lng),
    db.factory.findMany(),
    db.sprayEvent.findFirst({ where: { farmId: farm.id }, orderBy: { at: 'desc' } }),
    db.scan.findFirst({ where: { farmId: farm.id, createdAt: { gte: new Date(now.getTime() - SPRAY.reentryHours * 3_600_000) } }, orderBy: { createdAt: 'desc' } }),
  ])
  const sources = factories.map((f) => ({ ...f, activeMonths: f.activeMonths as number[] }))
  const exposure = computeExposure(farm, sources, weather.hours, now, EXPOSURE.osmSaturationDose)
  const current: WeatherHour | undefined = weather.hours.filter((h) => Date.parse(h.time) <= now.getTime()).at(-1)
  const suppressed = exposure.level >= FUSE.plumeSuppressLevel || (lastScan?.spraySuppressed ?? false)
  return {
    weather, sources, exposure, current, suppressed,
    window: spraySafeWindow(weather.hours, now, lastSpray?.at ?? null, suppressed),
    risk: diseaseWeather(weather.hours, now),
  }
}

/** The facts the plot plan needs. */
export async function plotFacts(
  farm: { id: string; lat: number; lng: number; district: string; irrigationSource: string; canalContaminated: boolean; soilPh: number | null },
  c: Awaited<ReturnType<typeof plotConditions>>,
): Promise<PlotFacts> {
  const zone = await db.zoneRisk.findUnique({ where: { district: farm.district } })
  const waterTest = await latestWaterTest(farm.id)
  const now = new Date()
  const recent = await db.scan.findMany({
    where: { farmId: farm.id, createdAt: { gte: new Date(now.getTime() - PATTERN_DAYS * 86_400_000) } },
    select: { createdAt: true, primaryCause: true, abioticScore: true, metalScore: true, abstained: true },
  })
  const nearestKm: PlotFacts['nearestKm'] = {}
  for (const s of c.sources) {
    const type = s.type as keyof PlotFacts['nearestKm']
    const km = distanceKm(s, farm)
    if (km < (nearestKm[type] ?? Infinity)) nearestKm[type] = km
  }
  return {
    irrigationSource: farm.irrigationSource, canalContaminated: farm.canalContaminated, soilPh: farm.soilPh,
    arsenicRisk: (zone?.arsenicRisk ?? null) as PlotFacts['arsenicRisk'],
    waterTest,
    repeatedPattern: summariseHistory(recent, now).repeatedPattern,
    exposureLevel: c.current ? c.exposure.level : null,
    nearestKm,
  }
}

const YEAR_MS = 365 * 86_400_000

/** Overall status of the newest lab result taken in the past year, or null. */
export async function latestWaterTest(farmId: string, now = new Date()) {
  const r = await db.labResult.findFirst({ where: { farmId, takenOn: { gte: new Date(now.getTime() - YEAR_MS) } }, orderBy: { takenOn: 'desc' } })
  return r ? assessWater(r).overall : null
}
