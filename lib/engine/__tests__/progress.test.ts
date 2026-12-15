import { describe, expect, it } from 'vitest'
import { compareScans } from '../progress'

describe('compareScans', () => {
  it('reports rises and falls, ignoring small wobble', () => {
    const r = compareScans({ bioticScore: 0.6, abioticScore: 0.2, metalScore: 0.2 }, { bioticScore: 0.3, abioticScore: 0.7, metalScore: 0.25 })
    expect(r.map((x) => x.trend)).toEqual(['down', 'up', 'steady'])
    expect(r[0]).toMatchObject({ from: 60, to: 30 })
  })
})
