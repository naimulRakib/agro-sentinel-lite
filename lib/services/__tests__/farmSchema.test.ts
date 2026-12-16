import { afterEach, describe, expect, it, vi } from 'vitest'
import { labResultSchema } from '../farmSchema'

const base = { farmId: 'f1', arsenic: '0.05' }

describe('lab result date', () => {
  afterEach(() => vi.useRealTimers())

  it('accepts today and rejects a date far in the future or before 2000', () => {
    expect(labResultSchema.safeParse({ ...base, takenOn: new Date().toISOString().slice(0, 10) }).success).toBe(true)
    expect(labResultSchema.safeParse({ ...base, takenOn: '2999-01-01' }).success).toBe(false)
    expect(labResultSchema.safeParse({ ...base, takenOn: '1999-12-31' }).success).toBe(false)
  })
  it('still accepts today after the server has been running for weeks', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-01T06:00:00Z'))
    expect(labResultSchema.safeParse({ ...base, takenOn: '2027-03-01' }).success).toBe(true)
  })
  it('needs at least one metal and reads blank fields as not measured', () => {
    expect(labResultSchema.safeParse({ farmId: 'f1', takenOn: '2026-12-01', arsenic: '', lead: '' }).success).toBe(false)
    expect(labResultSchema.safeParse({ farmId: 'f1', takenOn: '2026-12-01', arsenic: '', lead: '1' }).success).toBe(true)
  })
})
