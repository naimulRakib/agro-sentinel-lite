/**
 * What the photo model costs per scan, from token counts the API reported.
 * Prices are Google's published list prices for Gemini Flash-Lite (USD per million tokens) as read
 * on 2026-12-16 from ai.google.dev/gemini-api/docs/pricing. Check them before quoting; the free tier costs nothing.
 */
export const PRICE_USD_PER_MILLION = { input: 0.3, output: 2.5 }
/** For a rough BDT figure only; the rate moves. */
export const BDT_PER_USD = 120

export interface UsageRow { tokensIn: number | null; tokensOut: number | null; visionMs: number | null }

export const scanCostUsd = (tokensIn: number, tokensOut: number) =>
  (tokensIn * PRICE_USD_PER_MILLION.input + tokensOut * PRICE_USD_PER_MILLION.output) / 1_000_000

/** Only scans with a measured token count are used; the rest are reported as unmeasured. */
export function summariseCost(rows: UsageRow[]) {
  const measured = rows.filter((r): r is { tokensIn: number; tokensOut: number; visionMs: number | null } => r.tokensIn !== null && r.tokensOut !== null)
  if (measured.length === 0) return { measured: 0, unmeasured: rows.length, avgTokensIn: 0, avgTokensOut: 0, avgUsd: 0, avgBdt: 0, maxUsd: 0, avgSeconds: null as number | null }
  const costs = measured.map((r) => scanCostUsd(r.tokensIn, r.tokensOut))
  const total = costs.reduce((a, b) => a + b, 0)
  const timed = measured.filter((r) => r.visionMs !== null)
  return {
    measured: measured.length,
    unmeasured: rows.length - measured.length,
    avgTokensIn: Math.round(measured.reduce((a, r) => a + r.tokensIn, 0) / measured.length),
    avgTokensOut: Math.round(measured.reduce((a, r) => a + r.tokensOut, 0) / measured.length),
    avgUsd: total / measured.length,
    avgBdt: (total / measured.length) * BDT_PER_USD,
    maxUsd: Math.max(...costs),
    avgSeconds: timed.length ? timed.reduce((a, r) => a + (r.visionMs ?? 0), 0) / timed.length / 1000 : null,
  }
}
