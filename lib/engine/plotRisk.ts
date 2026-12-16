import { PLOT_RISK } from './thresholds'

export type RiskFactor = keyof typeof PLOT_RISK.weights

export interface PlotRiskInput {
  /** Smoke exposure 0..1 from the plume model, or null without weather. */
  exposure: number | null
  nearestSourceKm: number | null // null when no mapped source is in range
  waterTest: 'ok' | 'watch' | 'over' | null
  canalContaminated: boolean
  /** Water reported by farmers nearby this week. */
  waterReported: { fishKill: boolean }[]
  arsenicRisk: 'low' | 'medium' | 'high' | null
  soilPh: number | null
  /** Disease-weather days out of the last 7 (the worst disease), or null without weather. */
  diseaseDays: number | null
  /** Severity 1..3 of the worst approved field report nearby, or 0. */
  worstReport: number
}

/** Human, mapped and measured evidence only: the app's own past verdicts are never counted here. */
export function plotRisk(i: PlotRiskInput) {
  const water = Math.max(
    i.waterTest === 'over' ? 1 : i.waterTest === 'watch' ? 0.5 : 0,
    i.canalContaminated ? 0.7 : 0,
    i.waterReported.some((w) => w.fishKill) ? 0.8 : i.waterReported.length ? 0.5 : 0,
  )
  const soil = Math.max(
    i.arsenicRisk === 'high' ? 1 : i.arsenicRisk === 'medium' ? 0.5 : 0,
    i.soilPh !== null && i.soilPh < PLOT_RISK.lowPh ? 0.5 : 0,
  )
  const span = PLOT_RISK.sourceZeroKm - PLOT_RISK.sourceFullKm
  const level: Record<RiskFactor, number | null> = {
    smoke: i.exposure,
    water,
    sources: i.nearestSourceKm === null ? 0 : Math.min(1, Math.max(0, (PLOT_RISK.sourceZeroKm - i.nearestSourceKm) / span)),
    // With neither a district figure nor a pH, the soil is unknown, not safe.
    soil: i.arsenicRisk === null && i.soilPh === null ? null : soil,
    weather: i.diseaseDays === null ? null : i.diseaseDays / 7,
    reports: i.worstReport / 3,
  }
  const factors = (Object.keys(PLOT_RISK.weights) as RiskFactor[]).map((id) => {
    const max = PLOT_RISK.weights[id]
    const value = level[id]
    return { id, max, points: value === null ? null : Math.round(Math.min(1, Math.max(0, value)) * max) }
  })
  const score = factors.reduce((s, f) => s + (f.points ?? 0), 0)
  return {
    score,
    level: score >= PLOT_RISK.highAt ? ('high' as const) : score >= PLOT_RISK.moderateAt ? ('moderate' as const) : ('low' as const),
    unchecked: factors.reduce((s, f) => s + (f.points === null ? f.max : 0), 0),
    factors: factors.sort((a, b) => (b.points ?? -1) - (a.points ?? -1)),
  }
}
