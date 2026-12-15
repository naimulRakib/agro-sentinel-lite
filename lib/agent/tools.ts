import { db } from '../db'
import type { plotConditions } from '../services/conditions'
import type { Tool } from './run'

/**
 * Read-only tools, already bound to one plot: the model passes no arguments, so it cannot
 * ask about anyone else. Nothing here carries a name, contact detail or coordinate.
 */
export function plotTools(farmId: string, c: Awaited<ReturnType<typeof plotConditions>>): Record<string, Tool> {
  return {
    get_weather: {
      description: 'Current weather at the plot.',
      run: async () => (c.current ? { temperatureC: c.current.temperatureC, humidityPercent: c.current.humidity, windKmh: c.current.speedKmh, rainMm: c.current.precipitationMm } : null),
    },
    get_pollution_exposure: {
      description: 'Whether wind carried air from mapped kilns or industry to the plot in the past 7 days. level is 0..1 relative to the region.',
      run: async () => (c.current ? { level: +c.exposure.level.toFixed(2), sourcesUpwind: c.exposure.sources.length, nearest: c.exposure.sources.slice(0, 3).map((s) => ({ name: s.name, km: +s.distanceKm.toFixed(1) })) } : null),
    },
    get_spray_weather: {
      description: 'Whether and when the weather allows spraying in the next 48 hours (times are UTC; Bangladesh is UTC+6).',
      run: async () => ({ blockedByPollution: c.suppressed, firstSuitableHour: c.window.find((h) => h.safe)?.time ?? null, reasonNow: c.window[0]?.reason ?? null }),
    },
    get_disease_weather: {
      description: 'Days whose weather favoured rice blast or sheath blight. A rule of thumb, not a forecast.',
      run: async () => c.risk,
    },
    get_latest_scan: {
      description: 'Result of the latest leaf photo from this plot.',
      run: async () => {
        const scan = await db.scan.findFirst({ where: { farmId }, orderBy: { createdAt: 'desc' } })
        if (!scan) return { scansFromThisPlot: 0, meaning: 'No leaf photo has been taken on this plot, so nothing is known about the leaves. Say so.' }
        return { date: scan.createdAt.toISOString().slice(0, 10), verdict: scan.verdictBn, advice: scan.remedyBn, doNotSpray: scan.spraySuppressed }
      },
    },
  }
}
