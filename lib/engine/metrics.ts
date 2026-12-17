/**
 * Scoring for labelled test runs (spec section 11). Pure and seeded, so a results file can be
 * recomputed from its cases and get the same numbers, ranges included.
 *
 * 'unsure' is an abstention: it lowers recall and coverage, but never counts as a wrong answer.
 */
export interface ScoredCase {
  truth: string
  predicted: string // a label, or 'unsure'
  confidence?: number | null // the app's own confidence for its answer, 0..1, if recorded
}

export const UNSURE = 'unsure'

/** Rebuilds one case per counted cell, for result files that kept only the confusion matrix. */
export function casesFromMatrix(columns: string[], matrix: { truth: string; counts: number[] }[]): ScoredCase[] {
  return matrix.flatMap((row) => row.counts.flatMap((n, i) => Array.from({ length: n }, () => ({ truth: row.truth, predicted: columns[i] }))))
}

function point(cases: ScoredCase[], isDisease?: (label: string) => boolean) {
  const answered = cases.filter((c) => c.predicted !== UNSURE)
  const correct = answered.filter((c) => c.predicted === c.truth).length
  const classes = [...new Set(cases.map((c) => c.truth))]
  const f1 = classes.map((label) => {
    const tp = cases.filter((c) => c.truth === label && c.predicted === label).length
    const fp = cases.filter((c) => c.truth !== label && c.predicted === label).length
    const fn = cases.filter((c) => c.truth === label && c.predicted !== label).length
    return 2 * tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : 0
  })
  // The costly mistake: a case that is not a disease, answered as one, so a spray looks justified.
  const notDisease = isDisease ? cases.filter((c) => !isDisease(c.truth)) : []
  const falseDisease = isDisease ? notDisease.filter((c) => c.predicted !== UNSURE && isDisease(c.predicted)).length : 0
  return {
    total: cases.length,
    answered: answered.length,
    correct,
    accuracy: cases.length ? correct / cases.length : null,
    selectiveAccuracy: answered.length ? correct / answered.length : null,
    abstainRate: cases.length ? (cases.length - answered.length) / cases.length : null,
    macroF1: classes.length ? f1.reduce((s, x) => s + x, 0) / classes.length : null,
    notDisease: notDisease.length,
    falseDisease,
    falseDiseaseRate: notDisease.length ? falseDisease / notDisease.length : null,
  }
}

/**
 * Expected calibration error over answered cases that recorded a confidence: the gap between how
 * sure the app said it was and how often it was right, averaged over equal-width bins.
 */
export function calibrationError(cases: ScoredCase[], bins = 10): number | null {
  const scored = cases.filter((c) => c.predicted !== UNSURE && typeof c.confidence === 'number')
  if (!scored.length) return null
  let total = 0
  for (let b = 0; b < bins; b++) {
    const inBin = scored.filter((c) => {
      const k = Math.min(bins - 1, Math.floor(c.confidence! * bins))
      return k === b
    })
    if (!inBin.length) continue
    const acc = inBin.filter((c) => c.predicted === c.truth).length / inBin.length
    const conf = inBin.reduce((s, c) => s + c.confidence!, 0) / inBin.length
    total += (inBin.length / scored.length) * Math.abs(acc - conf)
  }
  return total
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Range = { low: number; high: number } | null
const RANGED = ['accuracy', 'selectiveAccuracy', 'abstainRate', 'macroF1', 'falseDiseaseRate'] as const

/** Percentile bootstrap 95% range: resample the cases with replacement, recompute, take the middle 95%. */
function bootstrap(cases: ScoredCase[], isDisease: ((l: string) => boolean) | undefined, resamples: number, seed: number) {
  const rand = mulberry32(seed)
  const draws: Record<(typeof RANGED)[number], number[]> = { accuracy: [], selectiveAccuracy: [], abstainRate: [], macroF1: [], falseDiseaseRate: [] }
  for (let r = 0; r < resamples; r++) {
    const sample = Array.from({ length: cases.length }, () => cases[Math.floor(rand() * cases.length)])
    const m = point(sample, isDisease)
    for (const key of RANGED) if (m[key] !== null) draws[key].push(m[key]!)
  }
  const range = (xs: number[]): Range => {
    if (xs.length < resamples * 0.9) return null // too many resamples had nothing to measure
    const s = [...xs].sort((a, b) => a - b)
    return { low: s[Math.floor(0.025 * (s.length - 1))], high: s[Math.ceil(0.975 * (s.length - 1))] }
  }
  return Object.fromEntries(RANGED.map((k) => [k, range(draws[k])])) as Record<(typeof RANGED)[number], Range>
}

export function confusion(cases: ScoredCase[]) {
  const labels = [...new Set(cases.map((c) => c.truth))].sort()
  const columns = [...new Set([...labels, ...cases.map((c) => c.predicted)])].sort((a, b) => (a === UNSURE ? 1 : b === UNSURE ? -1 : a.localeCompare(b)))
  return { columns, matrix: labels.map((truth) => ({ truth, counts: columns.map((p) => cases.filter((c) => c.truth === truth && c.predicted === p).length) })) }
}

export function metrics(cases: ScoredCase[], opts: { isDisease?: (label: string) => boolean; resamples?: number; seed?: number } = {}) {
  const { isDisease, resamples = 2000, seed = 1 } = opts
  return {
    ...point(cases, isDisease),
    calibrationError: calibrationError(cases),
    ranges: cases.length ? bootstrap(cases, isDisease, resamples, seed) : null,
    ...confusion(cases),
  }
}

export type Metrics = ReturnType<typeof metrics>
