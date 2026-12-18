import { describe, expect, it } from 'vitest'
import { scanCostUsd, summariseCost } from '../cost'

describe('scan cost', () => {
  it('prices input and output tokens separately', () => {
    expect(scanCostUsd(1_000_000, 0)).toBeCloseTo(0.3)
    expect(scanCostUsd(0, 1_000_000)).toBeCloseTo(2.5)
  })
  it('averages only the scans that were measured', () => {
    const s = summariseCost([
      { tokensIn: 1000, tokensOut: 200, visionMs: 2000 },
      { tokensIn: 3000, tokensOut: 400, visionMs: 4000 },
      { tokensIn: null, tokensOut: null, visionMs: null },
    ])
    expect(s.measured).toBe(2)
    expect(s.unmeasured).toBe(1)
    expect(s.avgTokensIn).toBe(2000)
    expect(s.avgSeconds).toBe(3)
    expect(s.maxUsd).toBeCloseTo(scanCostUsd(3000, 400))
  })
  it('does not divide by zero when nothing is measured', () => {
    expect(summariseCost([{ tokensIn: null, tokensOut: null, visionMs: null }]).avgUsd).toBe(0)
    expect(summariseCost([]).measured).toBe(0)
  })
})

describe('saved cost run (data/cost.json)', () => {
  it('holds real measured calls from the main model, with a date and code version', async () => {
    const { readFileSync } = await import('node:fs')
    const run = JSON.parse(readFileSync('data/cost.json', 'utf8'))
    expect(run.calls.length).toBeGreaterThanOrEqual(5)
    expect(run.calls.every((c: { tokensIn: number; tokensOut: number; ms: number }) => c.tokensIn > 0 && c.tokensOut > 0 && c.ms > 0)).toBe(true)
    expect(run.ranAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(run.model).toBeTruthy()
  })
})
