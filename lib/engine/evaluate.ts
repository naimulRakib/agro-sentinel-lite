/** Summary of labelled test results. 'unsure' is an abstention, counted apart from wrong answers. */
export interface EvalCase {
  truth: string
  predicted: string // a label, or 'unsure'
}

export function summarise(cases: EvalCase[]) {
  const answered = cases.filter((c) => c.predicted !== 'unsure')
  const correct = answered.filter((c) => c.predicted === c.truth).length
  const labels = [...new Set(cases.map((c) => c.truth))].sort()
  const columns = [...new Set([...labels, ...cases.map((c) => c.predicted)])].sort()
  return {
    total: cases.length,
    answered: answered.length,
    correct,
    accuracyWhenAnswered: answered.length ? correct / answered.length : null,
    accuracyOverall: cases.length ? correct / cases.length : null,
    abstainRate: cases.length ? (cases.length - answered.length) / cases.length : null,
    columns,
    matrix: labels.map((truth) => ({ truth, counts: columns.map((p) => cases.filter((c) => c.truth === truth && c.predicted === p).length) })),
  }
}

/**
 * Wilson 95% interval for k successes in n. Chosen over the normal approximation because it stays
 * inside 0..1 and behaves at small n and near 0 or 1, which is where our numbers are.
 */
export function wilson(k: number, n: number, z = 1.96): { low: number; high: number } | null {
  if (n <= 0 || k < 0 || k > n) return null
  const p = k / n
  const denom = 1 + (z * z) / n
  const centre = (p + (z * z) / (2 * n)) / denom
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) }
}

/** Officer labels against app answers, for the blind check. Healthy and can't-tell labels are not scored. */
export function officerAgreement(rows: { app: string; officer: string }[]) {
  const scored = rows.filter((r) => ['biotic', 'abiotic', 'heavy_metal'].includes(r.officer) || r.officer === 'healthy')
  const answered = scored.filter((r) => r.app !== 'unknown' && r.officer !== 'healthy')
  const agree = answered.filter((r) => r.app === r.officer).length
  // The costly mistake: the app says disease (so a spray looks justified) when the officer found something else.
  const notDisease = scored.filter((r) => r.officer !== 'biotic')
  const falseDisease = notDisease.filter((r) => r.app === 'biotic').length
  return {
    labelled: rows.length,
    answered: answered.length,
    agree,
    agreeInterval: wilson(agree, answered.length),
    notDisease: notDisease.length,
    falseDisease,
    falseDiseaseInterval: wilson(falseDisease, notDisease.length),
  }
}
