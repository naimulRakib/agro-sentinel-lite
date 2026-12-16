/** What a plot's scans say over time. Pure, so it is tested without a database. */
export interface HistoryScan {
  createdAt: Date
  primaryCause: string
  abioticScore: number
  metalScore: number
  abstained: boolean
}

export type Trend = 'rising' | 'falling' | 'steady' | 'unknown'

export interface PlotHistory {
  total: number
  answered: number
  byCause: Record<string, number>
  lastScanAt: Date | null
  /** Smoke, chemical or metal evidence in the latest three scans compared with the three before. */
  trend: Trend
  /** Three or more non-disease results in 30 days: worth telling an officer. */
  repeatedPattern: boolean
}

/** Smallest change in the average non-disease score that counts as movement. */
export const TREND_STEP = 0.1
export const PATTERN_DAYS = 30
export const PATTERN_COUNT = 3
const DAY_MS = 86_400_000
const WINDOW = 3

const pressure = (s: HistoryScan) => Math.max(s.abioticScore, s.metalScore)
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

export function summariseHistory(scans: HistoryScan[], now: Date): PlotHistory {
  const sorted = [...scans].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()) // newest first
  const byCause: Record<string, number> = {}
  for (const s of sorted) byCause[s.primaryCause] = (byCause[s.primaryCause] ?? 0) + 1

  // A scan that abstained has no reliable score, so it does not move the trend.
  const scored = sorted.filter((s) => !s.abstained)
  let trend: Trend = 'unknown'
  if (scored.length >= WINDOW + 1) {
    const latest = mean(scored.slice(0, WINDOW).map(pressure))
    const before = scored.slice(WINDOW, WINDOW * 2)
    const change = latest - mean(before.map(pressure))
    trend = change >= TREND_STEP ? 'rising' : change <= -TREND_STEP ? 'falling' : 'steady'
  }

  const since = now.getTime() - PATTERN_DAYS * DAY_MS
  const recentNonDisease = sorted.filter((s) => s.createdAt.getTime() >= since && (s.primaryCause === 'abiotic' || s.primaryCause === 'heavy_metal'))
  return {
    total: sorted.length,
    answered: scored.length,
    byCause,
    lastScanAt: sorted[0]?.createdAt ?? null,
    trend,
    repeatedPattern: recentNonDisease.length >= PATTERN_COUNT,
  }
}
