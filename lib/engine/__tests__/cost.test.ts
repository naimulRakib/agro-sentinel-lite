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
