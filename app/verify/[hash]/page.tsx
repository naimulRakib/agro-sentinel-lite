import { db } from '@/lib/db'
import { reportHash } from '@/lib/services/report'

export const metadata = { title: 'Verify a report', robots: { index: false } }

/** Public on purpose: shows no name, photo or exact location. */
export default async function VerifyPage({ params }: { params: Promise<{ hash: string }> }) {
  const { hash } = await params
  const report = /^[a-f0-9]{64}$/.test(hash)
    ? await db.report.findUnique({ where: { sha256: hash }, include: { scan: { include: { farm: true } } } })
    : null
  const intact = report ? (await reportHash(report.scan)).hash === hash : false

  return (
    <div className="container-x grid max-w-xl gap-4 py-10">
      <h1 className="section-title">Report check</h1>
      {!report ? <p className="alert alert-danger">No report with this code exists here.</p> : (
        <>
          <p className={`alert ${intact ? 'alert-success' : 'alert-danger'}`}>
            {intact ? 'The stored record matches this report.' : 'The record has changed since this report was made.'}
          </p>
          <dl className="card grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px]">
            <dt>Scan recorded</dt><dd>{report.scan.createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}</dd>
            <dt>District</dt><dd>{report.scan.farm.district}</dd>
            <dt>Assessment</dt><dd>{report.scan.primaryCause.replace('_', ' ')}</dd>
            <dt>Report made</dt><dd>{report.createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}</dd>
          </dl>
          <p className="text-[13px] text-[var(--ink-3)]">This checks the record is unchanged. It does not confirm the diagnosis.</p>
        </>
      )}
    </div>
  )
}
