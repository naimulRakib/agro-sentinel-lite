/**
 * Evidence ablation: judges each labelled scenario with parts of the evidence taken away.
 *
 *   npm run ablation -- --allow-synthetic
 *
 * Every scenario today is synthetic (lib/demo/evalScenarios.ts), so the run is refused without the
 * flag, and the output is stamped synthetic. It records the commit, case count and a hash of the cases.
 */
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { EVAL_SCENARIOS } from '../lib/demo/evalScenarios'
import { VARIANTS } from '../lib/engine/ablation'
import { metrics } from '../lib/engine/metrics'
import { diagnose } from '../lib/engine/pipeline'

const allowSynthetic = process.argv.includes('--allow-synthetic')
const synthetic = EVAL_SCENARIOS.filter((s) => s.synthetic)
if (synthetic.length && !allowSynthetic) {
  console.error(`${synthetic.length} of ${EVAL_SCENARIOS.length} scenarios are synthetic. Re-run with --allow-synthetic; the output will be stamped synthetic.`)
  process.exit(1)
}

const git = (cmd: string) => { try { return execSync(cmd, { encoding: 'utf8' }).trim() } catch { return null } }
const manifest = createHash('sha256').update(JSON.stringify(EVAL_SCENARIOS)).digest('hex').slice(0, 16)

const variants = VARIANTS.map((v) => {
  const cases = EVAL_SCENARIOS.map((s) => {
    const { verdict } = diagnose(v.apply(s.evidence))
    const predicted = verdict.primary_cause === 'unknown' ? 'unsure' : verdict.primary_cause
    return { id: s.id, truth: s.truth, predicted, confidence: predicted === 'unsure' ? null : verdict.confidence }
  })
  const m = metrics(cases, { isDisease: (l) => l === 'biotic' })
  console.log(`${v.label.padEnd(36)} accuracy ${m.correct}/${m.total}  wrong "disease" ${m.falseDisease}/${m.notDisease}  not sure ${m.total - m.answered}`)
  return { id: v.id, label: v.label, ...m, cases }
})

const report = {
  question: 'What does each kind of evidence change in the answers?',
  synthetic: synthetic.length > 0,
  labelSources: [...new Set(EVAL_SCENARIOS.map((s) => s.labelSource))],
  caseCount: EVAL_SCENARIOS.length,
  manifestHash: manifest,
  commit: git('git rev-parse --short HEAD'),
  uncommittedChanges: Boolean(git('git status --porcelain --untracked-files=no')),
  ranAt: new Date().toISOString(),
  variants,
}
writeFile('data/ablation.json', JSON.stringify(report, null, 2) + '\n').then(() => console.log(`wrote data/ablation.json (${report.caseCount} cases, commit ${report.commit}${report.uncommittedChanges ? ' with uncommitted changes' : ''})`))
