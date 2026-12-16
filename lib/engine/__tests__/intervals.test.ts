import { describe, expect, it } from 'vitest'
import { officerAgreement, wilson } from '../evaluate'

describe('wilson interval', () => {
  it('matches a published value (10 of 100: 5.5% to 17.4%)', () => {
    const w = wilson(10, 100)!
    expect(w.low).toBeCloseTo(0.0552, 3)
    expect(w.high).toBeCloseTo(0.1744, 3)
  })
  it('stays inside 0..1 at the edges', () => {
    expect(wilson(0, 5)!.low).toBe(0)
    expect(wilson(5, 5)!.high).toBe(1)
    expect(wilson(0, 5)!.high).toBeGreaterThan(0.4)
  })
  it('has no interval without data', () => {
    expect(wilson(0, 0)).toBeNull()
    expect(wilson(3, 2)).toBeNull()
  })
})

describe('officer agreement', () => {
  const rows = [
    { app: 'biotic', officer: 'biotic' },
    { app: 'biotic', officer: 'abiotic' }, // false disease
    { app: 'abiotic', officer: 'abiotic' },
    { app: 'unknown', officer: 'abiotic' }, // abstained: not scored for agreement
    { app: 'biotic', officer: 'healthy' }, // false disease
    { app: 'biotic', officer: 'unclear' }, // not scored at all
  ]
  it('scores agreement only where both gave a cause', () => {
    const a = officerAgreement(rows)
    expect(a.labelled).toBe(6)
    expect(a.answered).toBe(3)
    expect(a.agree).toBe(2)
  })
  it('counts disease called when the officer found something else', () => {
    const a = officerAgreement(rows)
    expect(a.notDisease).toBe(4)
    expect(a.falseDisease).toBe(2)
  })
})
