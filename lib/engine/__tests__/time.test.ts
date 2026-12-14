import { describe, expect, it } from 'vitest'
import { dhakaDay } from '../time'

describe('dhakaDay', () => {
  it('rolls over at midnight in Bangladesh, not in UTC', () => {
    expect(dhakaDay('2026-12-14T17:59:00Z')).toBe('2026-12-14')
    expect(dhakaDay('2026-12-14T18:00:00Z')).toBe('2026-12-15')
  })
})
