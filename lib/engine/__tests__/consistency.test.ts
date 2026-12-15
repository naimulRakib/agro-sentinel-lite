import { describe, expect, it } from 'vitest'
import { consistentCandidate } from '../consistency'

const c = (disease_id: string, confidence = 0.9) => ({ disease_id, confidence })

describe('consistentCandidate', () => {
  it('keeps a name that matches what was seen', () => {
    expect(consistentCandidate([c('brown_spot', 0.4), c('blast')], { lesion_shape: 'pointed_spindle' })?.disease_id).toBe('blast')
  })
  it('drops a name that contradicts it, without falling back to the runner-up', () => {
    expect(consistentCandidate([c('blast'), c('brown_spot', 0.4)], { lesion_shape: 'long_band' })).toBeUndefined()
    expect(consistentCandidate([c('bacterial_blight')], { lesions_start: 'inside_blade' })).toBeUndefined()
  })
  it('does not block when nothing was recorded, or for unconstrained diseases', () => {
    expect(consistentCandidate([c('blast')], {})?.disease_id).toBe('blast')
    expect(consistentCandidate([c('tungro')], { lesion_shape: 'none' })?.disease_id).toBe('tungro')
    expect(consistentCandidate([], {})).toBeUndefined()
  })
})
