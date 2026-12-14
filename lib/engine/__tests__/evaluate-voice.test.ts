import { describe, expect, it } from 'vitest'
import { routeQuestion } from '../../voice/intent'
import { summarise } from '../evaluate'

describe('evaluation summary', () => {
  it('counts abstentions apart from errors', () => {
    const s = summarise([
      { truth: 'blast', predicted: 'blast' }, { truth: 'blast', predicted: 'brown_spot' },
      { truth: 'brown_spot', predicted: 'unsure' }, { truth: 'brown_spot', predicted: 'brown_spot' },
    ])
    expect(s).toMatchObject({ total: 4, answered: 3, correct: 2, accuracyOverall: 0.5, abstainRate: 0.25 })
    expect(s.accuracyWhenAnswered).toBeCloseTo(2 / 3)
  })
  it('reports nothing rather than zero for an empty set', () => {
    expect(summarise([])).toMatchObject({ total: 0, accuracyOverall: null, abstainRate: null })
  })
})

describe('question routing', () => {
  it.each([
    ['আমার ধানের পাতায় দাগ', 'scan'],
    ['রোগে কোন ওষুধ দেব', 'spray'],
    ['আজ বৃষ্টি হবে?', 'weather'],
    ['জমিতে ধোঁয়া আসে', 'survey'],
    ['I want to add plot', 'farm'],
  ])('%s → %s', (text, id) => expect(routeQuestion(text)?.id).toBe(id))
  it('does not guess', () => expect(routeQuestion('কেমন আছেন')).toBeNull())
})
