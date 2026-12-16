/* eslint-disable @next/next/no-img-element -- private image served by an authenticated route */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ScanVerdict from '../../components/ScanVerdict'
import DeleteButton from '../../components/DeleteButton'
import OutcomeForm from '../../components/OutcomeForm'
import PlumeMap from '../../components/PlumeMap'
import ReadAloud from '../../components/ReadAloud'
import WhyPanel from '../../components/WhyPanel'
import SecondOpinionCard from '../../components/SecondOpinionCard'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { canComplain } from '@/lib/engine/complaint'
import { compareScans, FOLLOW_UP } from '@/lib/engine/progress'
import type { StoredTrace } from '@/lib/services/trace'

export const metadata = { title: 'Scan result' }

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { farm: true } })
  if (!scan?.trace) notFound()
  const { verdict, sources, weatherAt, surveyed, photoAnalysed, photoCached, stages, second, replay } = scan.trace as unknown as StoredTrace

  const previous = await db.scan.findFirst({
    where: { farmId: scan.farmId, id: { not: scan.id }, createdAt: { lt: scan.createdAt, gte: new Date(scan.createdAt.getTime() - FOLLOW_UP.windowDays * 86_400_000) } },
    orderBy: { createdAt: 'desc' },
  })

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
        <div role="status" className="card text-[14px]" style={{ background: 'var(--warn-soft)' }}><ul className="m-0 list-none p-0">{missing.map((m) => <li key={String(m)}>{m}</li>)}</ul></div>
      )}
      {scan.imagePath && <img src={`/api/scans/${scan.id}/image`} alt="Scanned leaf" className="max-h-72 rounded-lg object-contain" />}
      <ScanVerdict result={verdict} />
      {verdict.remedy_bn && <ReadAloud text={`${verdict.final_diagnosis ?? ''}। ${verdict.remedy_bn}`} />}
      {previous && (
        <section className="card grid gap-1">
          <h2 className="m-0 text-[1.1rem] font-semibold">Since the last scan · আগের পরীক্ষার পর</h2>
          <p className="m-0 text-[13px] text-[var(--ink-3)]">Compared with {previous.createdAt.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' })} on this plot. Evidence scores out of 100.</p>
          {compareScans(previous, scan).map((c) => (
            <p key={c.label} className="m-0 flex justify-between text-[14px]">
              <span>{c.label}</span>
              <span className="mono">{c.from} → {c.to} {c.trend === 'up' ? '▲ rising' : c.trend === 'down' ? '▼ falling' : 'steady'}</span>
            </p>
          ))}
        </section>
      )}
      <WhyPanel verdict={verdict} sources={sources} />
      {second && <SecondOpinionCard opinion={second} />}
      {stages && stages.length > 0 && (
        <section className="card grid gap-1">
          <h2 className="m-0 text-[1.1rem] font-semibold">How this result was made</h2>
          {[...stages].sort((a, b) => b.ms - a.ms).map((s) => <p key={s.name} className="m-0 flex justify-between text-[14px]"><span>{s.name}{s.name === 'Photo analysis' && photoCached ? ' (reused from an earlier scan of this photo)' : ''}</span><span className="mono">{s.ms} ms</span></p>)}
          <p className="m-0 text-[13px] text-[var(--ink-3)]">Steps ran at the same time where they could, so the times do not add up to the total wait.</p>
        </section>
      )}
      {replay && <PlumeMap replay={replay} />}
      {scan.verifiedAt && scan.officerCause
        ? <p className="card m-0 text-[14px]">An agriculture officer confirmed this on {scan.verifiedAt.toISOString().slice(0, 10)}: {({ biotic: 'crop disease', abiotic: 'smoke or chemical damage', heavy_metal: 'heavy metal', healthy: 'the crop looked healthy', unclear: 'the officer could not tell' } as Record<string, string>)[scan.officerCause] ?? scan.officerCause}. · কৃষি কর্মকর্তা নিশ্চিত করেছেন</p>
        : <OutcomeForm scanId={scan.id} current={scan.officerCause} />}
      <DeleteButton url={`/api/scans/${scan.id}`} label="Delete this scan" question="Delete this scan, its photo and its reports? · স্ক্যানটি মুছবেন?" />
      <div className="flex flex-wrap gap-3">
        <Link href="/scan" className="btn-primary no-underline">New scan</Link>
        <a href={`/api/scans/${scan.id}/report`} className="btn-secondary no-underline">Evidence report (PDF)</a>
        {canComplain(scan) && <Link href={`/scan/${scan.id}/complaint`} className="btn-secondary no-underline">Complaint letter · অভিযোগপত্র</Link>}
        <Link href="/dashboard" className="btn-ghost no-underline">Dashboard</Link>
      </div>
    </div>
  )
}
