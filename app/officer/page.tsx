/* eslint-disable @next/next/no-img-element -- private image served by an authenticated route */
import { redirect } from 'next/navigation'
import OfficerReview from '../components/OfficerReview'
import { requireSession } from '@/lib/auth/session'
import { isOfficer, reviewQueue } from '@/lib/services/officer'

export const metadata = { title: 'Officer review' }

const CAUSE: Record<string, string> = { biotic: 'Crop disease signs', abiotic: 'Smoke or chemical signs', heavy_metal: 'Heavy metal signs', unknown: 'App said "not sure"' }

export default async function OfficerPage() {
  const session = await requireSession()
  if (!isOfficer(session.role)) redirect('/dashboard')
  const { waiting, done } = await reviewQueue(session)

  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <header className="grid gap-1">
        <h1 className="section-title">Scans to confirm</h1>
        <p className="m-0 text-[14px]">Only scans from your district whose owners agreed to share appear here, without names. Your finding becomes the label the app is checked against. You have confirmed {done}.</p>
      </header>
      {waiting.length === 0 && <p className="card m-0">Nothing waiting.</p>}
      {waiting.map((s) => (
        <article key={s.id} className="card grid gap-3 sm:grid-cols-[10rem_1fr]" aria-label={`Scan from ${s.farm.district}, ${s.createdAt.toISOString().slice(0, 10)}`}>
          <img src={`/api/scans/${s.id}/image`} alt="Scanned leaf" className="max-h-40 rounded-lg object-contain" />
          <div className="grid content-start gap-2">
            <p className="m-0 text-[14px]">{s.farm.district} · {s.createdAt.toISOString().slice(0, 10)}</p>
            <p className="m-0 text-[14px] font-medium">App said: {CAUSE[s.primaryCause] ?? s.primaryCause}{s.spraySuppressed ? ' · spraying advised against' : ''}</p>
            <p className="m-0 text-[13px] text-[var(--ink-3)]">What do you find?</p>
            <OfficerReview scanId={s.id} />
          </div>
        </article>
      ))}
    </div>
  )
}
