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
