/* eslint-disable @next/next/no-img-element -- private image served by an authenticated route */
import { redirect } from 'next/navigation'
import OfficerReview from '../components/OfficerReview'
import { requireSession } from '@/lib/auth/session'
import { canLabel, reviewQueue } from '@/lib/services/officer'

export const metadata = { title: 'Scans to label' }

export default async function OfficerPage() {
  const session = await requireSession()
  if (!canLabel(session.role)) redirect('/dashboard')
  const { waiting, done } = await reviewQueue(session)

  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <header className="grid gap-1">
        <h1 className="section-title">Scans to confirm</h1>
        <p className="m-0 text-[14px]">Only scans from your district whose owners agreed to share appear here, without names. You label each one before you see what the app said, so your finding is an independent check. You have labelled {done}.{session.role === 'field' ? ' Your labels measure how often the app is right. They are not shown to the farmer as an officer\'s confirmation and do not change any score; an officer may label the same scan separately.' : ''}</p>
      </header>
      {waiting.length === 0 && <p className="card m-0">Nothing waiting.</p>}
      {waiting.map((s) => (
        <article key={s.id} className="card grid gap-3 sm:grid-cols-[10rem_1fr]" aria-label={`Scan from ${s.farm.district}, ${s.createdAt.toISOString().slice(0, 10)}`}>
          <img src={`/api/scans/${s.id}/image`} alt="Scanned leaf" className="max-h-40 rounded-lg object-contain" />
          <div className="grid content-start gap-2">
            <p className="m-0 text-[14px]">{s.farm.district} · {s.createdAt.toISOString().slice(0, 10)}</p>
            <p className="m-0 text-[13px] text-[var(--ink-3)]">What do you find? The app&apos;s answer is shown after you choose.</p>
            <OfficerReview scanId={s.id} />
          </div>
        </article>
      ))}
    </div>
  )
}
