import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { calibrationError, casesFromMatrix, metrics, type ScoredCase } from '../metrics'

const c = (truth: string, predicted: string, confidence?: number): ScoredCase => ({ truth, predicted, confidence })
const isDisease = (l: string) => l === 'biotic'

describe('metrics', () => {
  it('keeps abstentions apart from wrong answers', () => {
    const m = metrics([c('a', 'a'), c('a', 'unsure'), c('b', 'b'), c('b', 'a')], { resamples: 50 })
    expect(m).toMatchObject({ total: 4, answered: 3, correct: 2, accuracy: 0.5, abstainRate: 0.25 })
    expect(m.selectiveAccuracy).toBeCloseTo(2 / 3)
  })

  it('computes macro-F1 over the true classes', () => {
    // a: tp 1, fp 1, fn 1 -> 0.5. b: tp 1, fp 0, fn 1 -> 2/3.
    const m = metrics([c('a', 'a'), c('a', 'unsure'), c('b', 'b'), c('b', 'a')], { resamples: 50 })
    expect(m.macroF1).toBeCloseTo((0.5 + 2 / 3) / 2)
  })

  it('counts wrong "disease" answers only among cases that are not disease', () => {
    const m = metrics([c('abiotic', 'biotic'), c('abiotic', 'unsure'), c('heavy_metal', 'heavy_metal'), c('biotic', 'biotic')], { isDisease, resamples: 50 })
    expect(m).toMatchObject({ notDisease: 3, falseDisease: 1 })
    expect(m.falseDiseaseRate).toBeCloseTo(1 / 3)
    expect(metrics([c('biotic', 'biotic')], { resamples: 50 }).falseDiseaseRate).toBeNull()
  })

  it('measures calibration: perfectly calibrated is 0, overconfident is the gap', () => {
    expect(calibrationError([c('a', 'a', 0.95), c('a', 'a', 0.95)])).toBeCloseTo(0.05)
    expect(calibrationError([c('a', 'a', 0.9), c('a', 'b', 0.9)])).toBeCloseTo(0.4)
    expect(calibrationError([c('a', 'unsure', 0.9)])).toBeNull()
    expect(calibrationError([c('a', 'a')])).toBeNull()
  })

  it('gives the same seeded bootstrap range every time, around the point value', () => {
    const cases = [...Array(30)].map((_, i) => c('a', i % 3 ? 'a' : 'b'))
    const one = metrics(cases).ranges!.accuracy!
    expect(metrics(cases).ranges!.accuracy).toEqual(one)
    expect(one.low).toBeLessThan(2 / 3)
    expect(one.high).toBeGreaterThan(2 / 3)
  })

  it('rebuilds the cases of a saved run from its matrix and agrees with it', () => {
    for (const file of ['data/evaluation.json', 'data/evaluation-uci.json']) {
      const run = JSON.parse(readFileSync(file, 'utf8'))
      const m = metrics(casesFromMatrix(run.columns, run.matrix), { resamples: 50 })
      expect(m).toMatchObject({ total: run.total, answered: run.answered, correct: run.correct })
    }
  })
})
