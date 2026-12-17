import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EVAL_SCENARIOS } from '../../demo/evalScenarios'
import { VARIANTS } from '../ablation'
import { computeExposure } from '../exposure'
import { diagnose } from '../pipeline'

const byId = (id: string) => VARIANTS.find((v) => v.id === id)!

describe('evidence ablation', () => {
  it('every scenario is labelled synthetic and covers all three causes', () => {
    expect(EVAL_SCENARIOS.every((s) => s.synthetic && s.labelSource)).toBe(true)
    expect(new Set(EVAL_SCENARIOS.map((s) => s.truth))).toEqual(new Set(['biotic', 'abiotic', 'heavy_metal']))
  })

  it('"photo only" removes every non-photo input', () => {
    for (const s of EVAL_SCENARIOS) {
      const e = byId('photo').apply(s.evidence)
      expect(e).toMatchObject({ sources: [], weather: [], canalContaminated: false, arsenicRisk: null, waterTest: null, confirmedMetal90d: 0, confirmedDiseaseNearby: 0 })
      expect(e.photo).toBe(s.evidence.photo)
    }
  })

  it('"everything except the plume" leaves no smoke dose but keeps the sources for the metal score', () => {
    const kiln = EVAL_SCENARIOS.find((s) => s.id === 'kiln-burn')!.evidence
    const e = byId('full_minus_plume').apply(kiln)
    expect(computeExposure(kiln.field, kiln.sources, kiln.weather, kiln.now).level).toBeGreaterThan(0)
    expect(computeExposure(e.field, e.sources, e.weather, e.now).level).toBe(0)
    expect(e.sources).toHaveLength(kiln.sources.length)
  })

  it('the saved results match what the code gives now', () => {
    const saved = JSON.parse(readFileSync('data/ablation.json', 'utf8'))
    const hash = createHash('sha256').update(JSON.stringify(EVAL_SCENARIOS)).digest('hex').slice(0, 16)
    expect(saved.manifestHash, 'scenarios changed: run npm run ablation -- --allow-synthetic').toBe(hash)
    expect(saved.synthetic).toBe(true)
    for (const v of VARIANTS) {
      const run = saved.variants.find((r: { id: string }) => r.id === v.id)
      const now = EVAL_SCENARIOS.map((s) => {
        const p = diagnose(v.apply(s.evidence)).verdict.primary_cause
        return p === 'unknown' ? 'unsure' : p
      })
      expect(run.cases.map((c: { predicted: string }) => c.predicted), `${v.id} changed: run npm run ablation -- --allow-synthetic`).toEqual(now)
    }
  })
})
