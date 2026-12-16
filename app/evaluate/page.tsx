import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { db } from '@/lib/db'
import { summariseCost } from '@/lib/engine/cost'
import { officerAgreement, wilson, type summarise } from '@/lib/engine/evaluate'

export const metadata = { title: 'How accurate is it?' }
export const dynamic = 'force-dynamic'

type Report = ReturnType<typeof summarise> & { dataset: string; model: string; ranAt: string; failed: number }

const percent = (n: number | null) => (n === null ? '—' : `${Math.round(n * 100)}%`)
const range = (k: number, n: number) => { const w = wilson(k, n); return w ? `95% range ${Math.round(w.low * 100)}–${Math.round(w.high * 100)}%` : '' }

export default async function EvaluatePage() {
  const report: Report | null = await readFile(path.join(process.cwd(), 'data', 'evaluation.json'), 'utf8')
    .then((text) => JSON.parse(text))
    .catch(() => null)
  const trained: { trainImages: number; fieldTest?: { n: number; correct: number; accuracy: number; answered: number; correctWhenAnswered: number } } | null =
    await readFile(path.join(process.cwd(), 'data', 'model-eval.json'), 'utf8').then((text) => JSON.parse(text)).catch(() => null)
  const reported = await db.scan.findMany({ where: { officerCause: { not: null }, isDemoData: false }, select: { primaryCause: true, officerCause: true, verifiedAt: true } })
  const answered = reported.filter((s) => s.primaryCause !== 'unknown')
  const blind = officerAgreement(reported.filter((s) => s.verifiedAt).map((s) => ({ app: s.primaryCause, officer: s.officerCause! })))
  const cost = summariseCost(await db.scan.findMany({ where: { isDemoData: false }, select: { tokensIn: true, tokensOut: true, visionMs: true } }))
  const agreed = answered.filter((s) => s.primaryCause === s.officerCause).length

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
      </section>
      <section className="card grid gap-1">
        <h2 className="m-0 text-[1.1rem] font-semibold">What one scan costs us</h2>
        {cost.measured === 0 ? <p className="m-0 text-[14px]">No real scan has been measured yet.</p> : (
          <p className="m-0 text-[14px]">Measured on {cost.measured} real scans: about {cost.avgTokensIn} tokens in and {cost.avgTokensOut} out, {cost.avgSeconds !== null ? `${cost.avgSeconds.toFixed(1)} seconds, ` : ''}which is ${cost.avgUsd.toFixed(4)} (about BDT {cost.avgBdt.toFixed(2)}) at Google&apos;s list price. The dearest scan was ${cost.maxUsd.toFixed(4)}. {cost.unmeasured > 0 ? `${cost.unmeasured} scans were not measured.` : ''}</p>
        )}
      </section>
      <p className="text-[13px] text-[var(--ink-3)]">Smoke and heavy-metal scoring have no labelled test data and are unmeasured.</p>
    </div>
  )
}
