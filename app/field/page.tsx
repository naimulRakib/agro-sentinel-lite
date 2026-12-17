/* eslint-disable @next/next/no-img-element -- private image served by an authenticated route */
import { redirect } from 'next/navigation'
import FieldReportForm from '../components/FieldReportForm'
import FieldReview from '../components/FieldReview'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { isOfficer } from '@/lib/services/officer'
import { districtScope } from '@/lib/services/field'
import { canReport, CATEGORY_NAME, describeMeasures, SEVERITY_NAME, type Category } from '@/lib/services/fieldSchema'
import { getLang } from '@/lib/i18n/server'
import { dateLocale, pick } from '@/lib/i18n/text'

export const metadata = { title: 'Field reports' }

const STATUS: Record<string, [string, string]> = { submitted: ['Waiting for approval', 'অনুমোদনের অপেক্ষায়'], verified: ['Approved', 'অনুমোদিত'], rejected: ['Rejected', 'বাতিল'] }

export default async function FieldPage() {
  const session = await requireSession()
  if (!canReport(session.role)) redirect('/dashboard')
  const lang = await getLang()
  const t = pick(lang)
  const at = lang === 'bn' ? 1 : 0
  const supervisor = isOfficer(session.role)
  const [mine, waiting] = await Promise.all([
    db.fieldReport.findMany({ where: { userId: session.userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
    supervisor
      ? db.fieldReport.findMany({ where: { status: 'submitted', userId: { not: session.userId }, ...(await districtScope(session)) }, orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }], take: 50 })
      : [],
  ])
  const title = (r: { category: string; severity: number; createdAt: Date }) =>
    `${CATEGORY_NAME[r.category as Category]?.[at] ?? r.category} · ${SEVERITY_NAME[r.severity - 1]?.[at]} · ${r.createdAt.toLocaleDateString(dateLocale(lang), { timeZone: 'Asia/Dhaka' })}`

  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <header className="grid gap-1">
        <h1 className="section-title">{t('Field reports', 'মাঠ প্রতিবেদন')}</h1>
        <p className="m-0 text-[14px]"><a href="/officer">{t('Label shared scans blind', 'শেয়ার করা স্ক্যান না দেখে চিহ্নিত করুন')}</a></p>
        <p className="m-0 text-[14px]">{t('An observation reaches nearby farmers only after a supervisor approves it, and never with your name.', 'তত্ত্বাবধায়ক অনুমোদন দিলে তবেই আশপাশের কৃষকরা পর্যবেক্ষণটি দেখেন, কখনো আপনার নাম ছাড়া।')}</p>
      </header>
      {supervisor && (
        <section className="grid gap-3" aria-labelledby="waiting">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="waiting" className="m-0 text-[1.1rem] font-semibold">{t('Waiting for your approval', 'আপনার অনুমোদনের অপেক্ষায়')}</h2>
            <a className="btn-ghost no-underline" href="/api/field-reports" download>{t('Download CSV', 'CSV নামান')}</a>
          </div>
          {waiting.length === 0 && <p className="card m-0">{t('Nothing waiting.', 'কিছু অপেক্ষায় নেই।')}</p>}
          {waiting.map((r) => (
            <article key={r.id} className="card grid gap-2">
              <p className="m-0 font-medium">{title(r)}</p>
              {r.note && <p className="m-0 text-[14px]">{r.note}</p>}
              {describeMeasures(r.measures, at) && <p className="m-0 text-[14px]">{describeMeasures(r.measures, at)}</p>}
              <p className="m-0 text-[13px] text-[var(--ink-3)]">{r.lat.toFixed(4)}, {r.lng.toFixed(4)}{r.accuracyM !== null && ` (±${Math.round(r.accuracyM)} m)`}{r.locatedBy === 'map' && t(', placed on the map', ', মানচিত্রে বসানো')}</p>
              {r.imagePath && <img src={`/api/field-reports/${r.id}/image`} alt={t('Photo from the field', 'মাঠের ছবি')} className="max-h-48 justify-self-start rounded-lg" />}
              <FieldReview id={r.id} />
            </article>
          ))}
        </section>
      )}
      <FieldReportForm lang={lang} />
      <section className="grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Your reports', 'আপনার প্রতিবেদন')}</h2>
        {mine.length === 0 && <p className="m-0 text-[14px] text-[var(--ink-3)]">{t('None yet.', 'এখনো নেই।')}</p>}
        {mine.map((r) => (
          <p key={r.id} className="card card-sm m-0 flex flex-wrap justify-between gap-2 text-[14px]"><span>{title(r)}</span><span>{STATUS[r.status]?.[at]}</span></p>
        ))}
      </section>
    </div>
  )
}
