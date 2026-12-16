import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import PrintButton from '../../../components/PrintButton'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { complaint } from '@/lib/engine/complaint'
import { publishReport } from '@/lib/services/report'
import type { StoredTrace } from '@/lib/services/trace'

export const metadata = { title: 'Complaint letter' }

export default async function ComplaintPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { farm: true } })
  if (!scan?.trace) notFound()
  const letter = complaint({
    district: scan.farm.district, lat: scan.farm.lat, lng: scan.farm.lng, areaDecimal: scan.farm.areaDecimal,
    farmerName: session.name, scannedAt: scan.createdAt, today: new Date(),
    primaryCause: scan.primaryCause, abstained: scan.abstained,
    sources: (scan.trace as unknown as StoredTrace).sources,
  })
  if (!letter) notFound()
  const { hash, verifyUrl } = await publishReport(scan, await headers())

  return (
    <div className="container-x grid max-w-3xl gap-4 py-8 print:py-0">
      <p className="card m-0 text-[14px] print:hidden">Read the letter, print it, sign it and attach the evidence report. Change anything that is not true. Nothing is sent from this app. · পড়ে দেখুন, প্রিন্ট করে সই করুন। এই অ্যাপ থেকে কিছু পাঠানো হয় না।</p>
      <article lang="bn" className="card print-plain grid gap-3 text-[15px] leading-relaxed">
        <p className="m-0">তারিখ: {letter.date}</p>
        <p className="m-0">{letter.to.map((l) => <span key={l} className="block">{l}</span>)}</p>
        <h1 className="m-0 text-[1.1rem] font-semibold">বিষয়: {letter.subject}</h1>
        {letter.body.map((p) => <p key={p} className="m-0">{p}</p>)}
        {letter.sources.length > 0 && (
          <div>
            <ul className="m-0 pl-5">{letter.sources.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mb-0 mt-1">{letter.sourcesNote}</p>
          </div>
        )}
        <div>
          <p className="m-0">অতএব আবেদন:</p>
          <ol className="m-0 list-[bengali] pl-6">{letter.requests.map((r) => <li key={r}>{r}</li>)}</ol>
        </div>
        <div className="grid gap-3 pt-2">
          <p className="m-0">বিনীত,</p>
          <p className="m-0 pt-6">স্বাক্ষর: ______________________</p>
          <p className="m-0">নাম: {session.name}</p>
          <p className="m-0">মোবাইল: ______________________</p>
          <p className="m-0">গ্রাম ও উপজেলা: ______________________</p>
        </div>
        <p className="m-0 break-all text-[12px]">সংযুক্তি: ফসল পরীক্ষার প্রমাণ প্রতিবেদন। রেকর্ড অপরিবর্তিত আছে কি না যাচাই: <a href={verifyUrl}>{verifyUrl}</a> <span className="mono">({hash.slice(0, 12)})</span></p>
      </article>
      <div className="flex flex-wrap gap-3 print:hidden">
        <PrintButton label="Print or save as PDF · প্রিন্ট করুন" />
        <a href={`/api/scans/${scan.id}/report`} className="btn-secondary no-underline">Evidence report (PDF)</a>
        <Link href={`/scan/${scan.id}`} className="btn-ghost no-underline">Back to the result</Link>
      </div>
    </div>
  )
}
