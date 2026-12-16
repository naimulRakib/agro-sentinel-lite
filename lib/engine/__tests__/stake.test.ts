import { describe, expect, it } from 'vitest'
import { stake } from '../stake'

describe('crop at stake', () => {
  it('multiplies only what the farmer entered', () => {
    expect(stake({ pricePerMaund: 1200, expectedMaund: 20, sprayCostBdt: 800, blockedScans: 3 })).toEqual({ cropValue: 24000, sprayNotBought: 2400, blockedScans: 3 })
  })
  it('shows nothing it cannot compute', () => {
    expect(stake({ pricePerMaund: 1200, expectedMaund: null, sprayCostBdt: null, blockedScans: 2 })).toMatchObject({ cropValue: null, sprayNotBought: null })
    expect(stake({ pricePerMaund: null, expectedMaund: null, sprayCostBdt: 500, blockedScans: 0 }).sprayNotBought).toBeNull()
  })
})
