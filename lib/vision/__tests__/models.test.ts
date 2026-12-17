import { describe, expect, it } from 'vitest'
import { DEFAULT_BACKUPS, firstAnswer, visionModels } from '../models'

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
