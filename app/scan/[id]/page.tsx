/* eslint-disable @next/next/no-img-element -- private image served by an authenticated route */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ScanVerdict from '../../components/ScanVerdict'
import OutcomeForm from '../../components/OutcomeForm'
import PlumeMap from '../../components/PlumeMap'
import ReadAloud from '../../components/ReadAloud'
import WhyPanel from '../../components/WhyPanel'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import type { StoredTrace } from '@/lib/services/trace'

export const metadata = { title: 'Scan result' }

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { farm: true } })
  if (!scan?.trace) notFound()
  const { verdict, sources, weatherAt, surveyed, photoAnalysed, replay } = scan.trace as unknown as StoredTrace

  const missing = [
    !photoAnalysed && 'The photo could not be analysed (the AI service is not configured or did not answer).',
    !weatherAt && 'Weather was unavailable, so smoke exposure was not calculated.',
    !surveyed && 'This week’s survey is not filled in.',
  ].filter(Boolean)

  return (
    <div className="container-x grid max-w-3xl gap-5 py-8">
      <h1 className="section-title">{scan.farm.name}</h1>
      <p className="m-0 text-[13px] text-[var(--ink-3)]">{scan.createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}</p>
      {missing.length > 0 && (
        <ul role="status" className="card m-0 list-none text-[14px]" style={{ background: 'var(--warn-soft)' }}>{missing.map((m) => <li key={String(m)}>{m}</li>)}</ul>
      )}
      {scan.imagePath && <img src={`/api/scans/${scan.id}/image`} alt="Scanned leaf" className="max-h-72 rounded-lg object-contain" />}
      <ScanVerdict result={verdict} />
      {verdict.remedy_bn && <ReadAloud text={`${verdict.final_diagnosis ?? ''}। ${verdict.remedy_bn}`} />}
      <WhyPanel verdict={verdict} sources={sources} />
      {replay && <PlumeMap replay={replay} />}
      <OutcomeForm scanId={scan.id} current={scan.officerCause} />
      <div className="flex flex-wrap gap-3">
        <Link href="/scan" className="btn-primary no-underline">New scan</Link>
        <a href={`/api/scans/${scan.id}/report`} className="btn-secondary no-underline">Evidence report (PDF)</a>
        <Link href="/dashboard" className="btn-ghost no-underline">Dashboard</Link>
      </div>
    </div>
  )
}
