import { describe, expect, it } from 'vitest'
import { DEFAULT_BACKUPS, firstAnswer, visionModels, ATTEMPT_MS, attemptMs, VISION_BUDGET_MS } from '../models'

describe('photo model order', () => {
  it('puts the main model first, then backups, without repeats', () => {
    expect(visionModels({})).toEqual(['gemini-3.5-flash-lite', ...DEFAULT_BACKUPS])
    expect(visionModels({ GEMINI_MODEL: 'a', GEMINI_FALLBACK_MODELS: 'b, a ,c' })).toEqual(['a', 'b', 'c'])
    expect(visionModels({ GEMINI_MODEL: 'a', GEMINI_FALLBACK_MODELS: '' })).toEqual(['a'])
  })

  it('tries the main model twice, then each backup once', async () => {
    const asked: string[] = []
    const result = await firstAnswer(['main', 'b1', 'b2'], async (m) => { asked.push(m); if (m !== 'b2') throw new Error('down'); return 'ok' }, () => {})
    expect(asked).toEqual(['main', 'main', 'b1', 'b2'])
    expect(result).toEqual({ model: 'b2', value: 'ok' })
  })

  it('returns the main model when it answers, and null when nothing does', async () => {
    expect(await firstAnswer(['main', 'b1'], async () => 1)).toEqual({ model: 'main', value: 1 })
    expect(await firstAnswer(['main', 'b1'], async () => { throw new Error('down') }, () => {})).toBeNull()
  })
})

describe('time budget for the photo step', () => {
  it('gives each attempt at most 20 s, less near the end, and none when under 3 s remain', () => {
    expect(attemptMs(100_000, 0)).toBe(ATTEMPT_MS)
    expect(attemptMs(100_000, 90_000)).toBe(10_000)
    expect(attemptMs(100_000, 98_000)).toBe(0)
  })
  it('keeps the worst case under the scan form limit of 65 s', () => {
    // main model twice, then each backup once, every attempt timing out
    let now = 0
    const deadline = VISION_BUDGET_MS
    for (let i = 0; i < 4; i++) now += attemptMs(deadline, now)
    expect(now).toBeLessThanOrEqual(VISION_BUDGET_MS)
    expect(VISION_BUDGET_MS).toBeLessThan(65_000 - 10_000) // room left for weather, scoring and saving
  })
})
