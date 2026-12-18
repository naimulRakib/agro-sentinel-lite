import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { db } from '@/lib/db'
import { summariseCost } from '@/lib/engine/cost'
import { officerAgreement, wilson, type summarise } from '@/lib/engine/evaluate'
import { casesFromMatrix, metrics, type Metrics, type Range, type ScoredCase } from '@/lib/engine/metrics'

export const metadata = { title: 'How accurate is it?' }
export const dynamic = 'force-dynamic'

type Report = ReturnType<typeof summarise> & { dataset: string; model: string; ranAt: string; failed: number; commit?: string | null; cases?: ScoredCase[] }
type Ablation = {
  synthetic: boolean; labelSources: string[]; caseCount: number; manifestHash: string; commit: string | null; uncommittedChanges: boolean; ranAt: string
  variants: (Metrics & { id: string; label: string })[]
}

const readJson = <T,>(name: string): Promise<T | null> => readFile(path.join(process.cwd(), 'data', name), 'utf8').then((t) => JSON.parse(t) as T).catch(() => null)
const span = (r: Range | undefined) => (r ? `${Math.round(r.low * 100)}–${Math.round(r.high * 100)}%` : '—')

const percent = (n: number | null) => (n === null ? '—' : `${Math.round(n * 100)}%`)
const range = (k: number, n: number) => { const w = wilson(k, n); return w ? `95% range ${Math.round(w.low * 100)}–${Math.round(w.high * 100)}%` : '' }

export default async function EvaluatePage() {
  const report = await readJson<Report>('evaluation.json')
  // Per-photo records when the run saved them (needed for calibration); otherwise rebuilt from the matrix.
  const photoMetrics = report ? metrics(report.cases ?? casesFromMatrix(report.columns, report.matrix)) : null
  const ablation = await readJson<Ablation>('ablation.json')
  const trained: { trainImages: number; fieldTest?: { n: number; correct: number; accuracy: number; answered: number; correctWhenAnswered: number } } | null =
    await readFile(path.join(process.cwd(), 'data', 'model-eval.json'), 'utf8').then((text) => JSON.parse(text)).catch(() => null)
  const reported = await db.scan.findMany({ where: { officerCause: { not: null }, isDemoData: false }, select: { primaryCause: true, officerCause: true, verifiedAt: true } })
  const answered = reported.filter((s) => s.primaryCause !== 'unknown')
  const blind = officerAgreement(reported.filter((s) => s.verifiedAt).map((s) => ({ app: s.primaryCause, officer: s.officerCause! })))
  const cost = summariseCost(await db.scan.findMany({ where: { isDemoData: false }, select: { tokensIn: true, tokensOut: true, visionMs: true } }))
  // Without real scans on this machine, show the saved measurement run (npm run cost) instead.
  const costRun = await readJson<{ source: string; model: string; ranAt: string; commit: string | null; calls: { tokensIn: number; tokensOut: number; ms: number }[] }>('cost.json')
  const runCost = costRun ? summariseCost(costRun.calls.map((c) => ({ tokensIn: c.tokensIn, tokensOut: c.tokensOut, visionMs: c.ms }))) : null
  const agreed = answered.filter((s) => s.primaryCause === s.officerCause).length
  const fieldLabels = await db.scan.findMany({ where: { fieldAt: { not: null }, isDemoData: false }, select: { primaryCause: true, fieldCause: true, officerCause: true, verifiedAt: true } })
  const fieldBlind = officerAgreement(fieldLabels.map((s) => ({ app: s.primaryCause, officer: s.fieldCause! })))
  // Where a field worker and an officer both labelled the same scan blind: how often the people agree.
  const both = fieldLabels.filter((s) => s.verifiedAt && s.officerCause)
  const peopleAgree = both.filter((s) => s.fieldCause === s.officerCause).length

  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <h1 className="section-title">How accurate is it?</h1>
      <p className="m-0 text-[14px]"><a href="/research">How it decides, step by step</a></p>
      {!report ? (
        <p className="alert alert-warning">No evaluation has been run yet, so there is no accuracy figure to show.</p>
      ) : (
        <section className="grid gap-4">
          <p className="m-0 text-[14px]">Disease recognition on {report.total} labelled photos from {report.dataset}. Model: {report.model}. Because of results like these, the app reports signs of disease but does not name one. Run {report.ranAt.slice(0, 10)}. {report.failed} calls failed and are not counted.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Correct, all photos', percent(report.accuracyOverall), range(report.correct, report.total)],
              ['Correct when it answered', percent(report.accuracyWhenAnswered), range(report.correct, report.answered)],
              ['Answered "not sure"', percent(report.abstainRate), range(report.total - report.answered, report.total)],
            ].map(([label, value, interval]) => (
              <div key={label} className="card"><p className="m-0 text-[13px] text-[var(--ink-3)]">{label}</p><p className="m-0 text-[2rem] font-bold">{value}</p><p className="m-0 text-[12px] text-[var(--ink-3)]">{interval}</p></div>
            ))}
          </div>
          <div className="card overflow-x-auto" tabIndex={0} role="region" aria-label="Confusion matrix">
            <table className="w-full text-center text-[13px]">
              <caption className="pb-2 text-left">Rows: true disease. Columns: answer given.</caption>
              <thead><tr><th scope="col"><span className="visually-hidden">Actual cause</span></th>{report.columns.map((c) => <th key={c} scope="col" className="p-1">{c.replaceAll('_', ' ')}</th>)}</tr></thead>
              <tbody>{report.matrix.map((row) => <tr key={row.truth}><th scope="row" className="p-1 text-left">{row.truth.replaceAll('_', ' ')}</th>{row.counts.map((n, i) => <td key={report.columns[i]} className="p-1">{n}</td>)}</tr>)}</tbody>
            </table>
          </div>
          {photoMetrics && (
            <p className="m-0 text-[13px] text-[var(--ink-3)]">
              Macro-F1 over the {report.matrix.length} diseases: {photoMetrics.macroF1 === null ? '—' : photoMetrics.macroF1.toFixed(2)} (bootstrap 95% range {photoMetrics.ranges?.macroF1 ? `${photoMetrics.ranges.macroF1.low.toFixed(2)}–${photoMetrics.ranges.macroF1.high.toFixed(2)}` : '—'}).{' '}
              {photoMetrics.calibrationError === null ? 'Calibration error: this run did not save each photo\'s confidence, so it cannot be computed.' : `Calibration error: ${photoMetrics.calibrationError.toFixed(2)} (0 means its confidence matched how often it was right).`}{' '}
              {report.commit ? `Code version ${report.commit}.` : ''} Computed from the saved run, not typed in.
            </p>
          )}
        </section>
      )}
      {ablation && (
        <section className="grid gap-3" aria-labelledby="ablation">
          <h2 id="ablation" className="m-0 text-[1.1rem] font-semibold">What each kind of evidence changes</h2>
          {ablation.synthetic && (
            <p className="alert alert-warning m-0">Synthetic: {ablation.caseCount} scenarios {ablation.labelSources.join(', ')}, with the true cause chosen by us. They show what the rules do with each kind of evidence. They are not field accuracy.</p>
          )}
          <div className="card overflow-x-auto" tabIndex={0} role="region" aria-label="Evidence ablation">
            <table className="w-full text-[13px]">
              <caption className="pb-2 text-left">Same {ablation.caseCount} cases (disease, smoke or chemical, heavy metal), judged with parts of the evidence taken away.</caption>
              <thead><tr className="text-left">{['Evidence used', 'Right', 'Wrong "disease" calls', 'Not sure', 'Macro-F1'].map((h) => <th key={h} scope="col" className="p-1">{h}</th>)}</tr></thead>
              <tbody>{ablation.variants.map((v) => (
                <tr key={v.id} className={v.id === 'full' ? 'font-semibold' : undefined}>
                  <th scope="row" className="p-1 text-left">{v.label}</th>
                  <td className="p-1">{v.correct}/{v.total} <span className="font-normal text-[var(--ink-3)]">({span(v.ranges?.accuracy)})</span></td>
                  <td className="p-1">{v.falseDisease}/{v.notDisease}</td>
                  <td className="p-1">{v.total - v.answered}</td>
                  <td className="p-1">{v.macroF1 === null ? '—' : v.macroF1.toFixed(2)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="m-0 text-[12px] text-[var(--ink-3)]">From <span className="mono">npm run ablation</span>, {ablation.ranAt.slice(0, 10)}, code version {ablation.commit ?? 'unknown'}{ablation.uncommittedChanges ? ' with uncommitted changes' : ''}, cases {ablation.manifestHash}. Ranges are bootstrap 95%. A test fails if these numbers no longer match the code.</p>
        </section>
      )}
      {trained?.fieldTest && (
        <section className="card grid gap-1">
          <h2 className="m-0 text-[1.1rem] font-semibold">Our own trained model (not used)</h2>
          <p className="m-0 text-[14px]">We fine-tuned a small model on {trained.trainImages} public photos. On {trained.fieldTest.n} field photos it had not seen, it was right on {trained.fieldTest.correct} ({percent(trained.fieldTest.accuracy)}). It answered {trained.fieldTest.answered} with enough confidence and {trained.fieldTest.correctWhenAnswered} of those were right. Our bar was 80%, so the app does not use it to name diseases.</p>
        </section>
      )}
      <section className="card grid gap-1">
        <h2 className="m-0 text-[1.1rem] font-semibold">From the field</h2>
        <p className="m-0 text-[14px]">{reported.length ? `${reported.length} scans have an officer finding. Of ${answered.length} where the app gave an answer, ${agreed} agree. Blind labels by a signed-in officer, made before seeing the app's answer: ${blind.labelled}. Where both gave a cause: ${blind.agree} of ${blind.answered} agree${blind.answered ? ` (${range(blind.agree, blind.answered)})` : ''}. Where the officer found no disease, the app still said disease ${blind.falseDisease} of ${blind.notDisease} times.` : 'No officer findings have been reported yet.'}</p>
        <p className="m-0 text-[14px]">{fieldLabels.length ? `Field workers labelled ${fieldBlind.labelled} scans blind. Where both gave a cause, ${fieldBlind.agree} of ${fieldBlind.answered} agree with the app${fieldBlind.answered ? ` (${range(fieldBlind.agree, fieldBlind.answered)})` : ''}. ${both.length ? `On ${both.length} scans labelled by both a field worker and an officer, the two agree ${peopleAgree} times.` : 'No scan has been labelled by both a field worker and an officer yet.'} Field workers' labels are scored here only; they never count as an officer's confirmation.` : 'No field worker has labelled a scan yet.'}</p>
      </section>
      <section className="card grid gap-1">
        <h2 className="m-0 text-[1.1rem] font-semibold">What one scan costs us</h2>
        {cost.measured === 0 ? (
          runCost && costRun ? (
            <p className="m-0 text-[14px]">No real scan on this copy has been measured, so this is the saved measurement run: {runCost.measured} photo-model calls on {costRun.source}, {costRun.ranAt.slice(0, 10)}, model {costRun.model}. About {runCost.avgTokensIn} tokens in and {runCost.avgTokensOut} out, {runCost.avgSeconds !== null ? `${runCost.avgSeconds.toFixed(1)} seconds, ` : ''}which is ${runCost.avgUsd.toFixed(4)} (about BDT {runCost.avgBdt.toFixed(2)}) at Google&apos;s list price. The dearest call was ${runCost.maxUsd.toFixed(4)}. From <span className="mono">npm run cost</span>, not typed in.</p>
          ) : <p className="m-0 text-[14px]">No real scan has been measured yet.</p>
        ) : (
          <p className="m-0 text-[14px]">Measured on {cost.measured} real scans: about {cost.avgTokensIn} tokens in and {cost.avgTokensOut} out, {cost.avgSeconds !== null ? `${cost.avgSeconds.toFixed(1)} seconds, ` : ''}which is ${cost.avgUsd.toFixed(4)} (about BDT {cost.avgBdt.toFixed(2)}) at Google&apos;s list price. The dearest scan was ${cost.maxUsd.toFixed(4)}. {cost.unmeasured > 0 ? `${cost.unmeasured} scans were not measured.` : ''}</p>
        )}
      </section>
      <p className="text-[13px] text-[var(--ink-3)]">Smoke and heavy-metal scoring have no real labelled test data and are unmeasured in the field; the table above uses written scenarios.</p>
    </div>
  )
}
