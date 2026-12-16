import { describe, expect, it } from 'vitest'
import lit from '../../../data/literature/heavy_metals_bd.json'

const METALS = ['Cr', 'Pb', 'Cu', 'Zn', 'Ni', 'Cd'] as const

describe('published soil metal table', () => {
  it('gives every study a DOI and a table reference', () => {
    for (const s of lit.studies) {
      expect(s.doi).toMatch(/^10\.\d{4,9}\/\S+$/)
      expect(s.cite).toMatch(/Table \d/)
      expect(s.rows.length).toBeGreaterThan(0)
    }
  })
  it('holds a positive number or an explicit gap for every metal', () => {
    for (const row of lit.studies.flatMap((s) => s.rows as Record<(typeof METALS)[number], number | null>[])) {
      for (const m of METALS) expect(row[m] === null || (row[m] as number) > 0).toBe(true)
    }
    for (const m of METALS) expect(lit.limit[m]).toBeGreaterThan(0)
  })
})
