import { describe, expect, it } from 'vitest'
import { ABIOTIC_BASE, ABIOTIC_ROWS, BIOTIC_ROWS, engineAdds, METAL_BASE, METAL_ROWS } from '../../research/weights'
import { scoreBiotic } from '../biotic'
import { scoreMetal } from '../metal'
import { scoreAbiotic } from '../signals'

// Every input switched on, so the engine reports every factor it has.
const allAbiotic = scoreAbiotic({ ...ABIOTIC_BASE, ...Object.assign({}, ...ABIOTIC_ROWS.map((r) => r.input)) }).contributions.map((c) => c.key)
// A farmer's reported test is ignored when a lab result is on file, so also run once without the lab result.
const metalAll = Object.assign({}, ...METAL_ROWS.map((r) => r.input))
const allMetal = [...new Set([metalAll, { ...metalAll, waterTest: null }].flatMap((input) => scoreMetal({ ...METAL_BASE, ...input }).contributions.map((c) => c.key)))]
const allBiotic = scoreBiotic({ visionConfidence: 1, canMimicPollution: false, meanHumidity: 90, wetDays: 6, abioticScore: 0, confirmedNearby: 1 }).contributions.map((c) => c.key)

describe('/research shows what the engine does (spec section 9 drift test)', () => {
  it.each(ABIOTIC_ROWS.map((r) => [r.key, r] as const))('smoke row %s', (_, row) => expect(engineAdds.abiotic(row)).toBeCloseTo(row.shown, 9))
  it.each(METAL_ROWS.map((r) => [r.key, r] as const))('metal row %s', (_, row) => expect(engineAdds.metal(row)).toBe(row.shown))
  it.each(BIOTIC_ROWS.map((r) => [r.key, r] as const))('disease row %s', (_, row) => expect(engineAdds.biotic(row)).toBeCloseTo(row.shown, 9))

  it('lists every factor the engine has', () => {
    expect(allAbiotic.sort()).toEqual(ABIOTIC_ROWS.map((r) => r.key).sort())
    expect(allMetal.sort()).toEqual(METAL_ROWS.map((r) => r.key).sort())
    expect(allBiotic.sort()).toEqual(BIOTIC_ROWS.map((r) => r.key).sort())
  })
})
