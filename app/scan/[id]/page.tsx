/* eslint-disable @next/next/no-img-element -- private image served by an authenticated route */
import { visionModels } from '@/lib/vision/models'
import { weatherStamp } from '@/lib/engine/weatherStamp'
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
import { engineText } from '@/lib/i18n/engine'
import { getLang } from '@/lib/i18n/server'
import { dateLocale, num, pick } from '@/lib/i18n/text'
import { canComplain } from '@/lib/engine/complaint'
import { compareScans, FOLLOW_UP } from '@/lib/engine/progress'
import type { StoredTrace } from '@/lib/services/trace'

export const metadata = { title: 'Scan result' }

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const lang = await getLang()
  const t = pick(lang)
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { farm: true } })
  if (!scan?.trace) notFound()
  const { verdict, sources, weatherAt, surveyed, photoAnalysed, photoCached, photoModel, stages, second, replay } = scan.trace as unknown as StoredTrace

  const previous = await db.scan.findFirst({
    where: { farmId: scan.farmId, id: { not: scan.id }, createdAt: { lt: scan.createdAt, gte: new Date(scan.createdAt.getTime() - FOLLOW_UP.windowDays * 86_400_000) } },
    orderBy: { createdAt: 'desc' },
  })

  const missing = [
    !photoAnalysed && t('The photo could not be analysed (the AI service is not configured or did not answer).', 'ছবিটি বিশ্লেষণ করা যায়নি (এআই সেবা চালু নেই বা উত্তর দেয়নি)।'),
    !weatherAt && t('Weather was unavailable, so smoke exposure was not calculated.', 'আবহাওয়ার তথ্য না থাকায় ধোঁয়ার হিসাব করা যায়নি।'),
    !surveyed && t('This week’s survey is not filled in.', 'এ সপ্তাহের জরিপ পূরণ করা হয়নি।'),
  ].filter(Boolean)

  return (
    <div className="container-x grid max-w-3xl gap-5 py-8">
      <h1 className="section-title">{scan.farm.name}</h1>
      <p className="m-0 text-[13px] text-[var(--ink-3)]">{scan.createdAt.toLocaleString(dateLocale(lang), { timeZone: 'Asia/Dhaka' })}</p>
      {missing.length > 0 && (
        <div role="status" className="card text-[14px]" style={{ background: 'var(--warn-soft)' }}><ul className="m-0 list-none p-0">{missing.map((m) => <li key={String(m)}>{m}</li>)}</ul></div>
      )}
      {scan.imagePath && <img src={`/api/scans/${scan.id}/image`} alt={t('Scanned leaf', 'পরীক্ষা করা পাতা')} className="max-h-72 rounded-lg object-contain" />}
      <ScanVerdict result={verdict} lang={lang} />
      {verdict.remedy_bn && <ReadAloud text={`${verdict.final_diagnosis ?? ''}। ${verdict.remedy_bn}`} />}
      {previous && (
        <section className="card grid gap-1">
          <h2 className="m-0 text-[1.1rem] font-semibold">{t('Since the last scan · আগের পরীক্ষার পর', 'আগের পরীক্ষার পর')}</h2>
          <p className="m-0 text-[13px] text-[var(--ink-3)]">{t(`Compared with ${previous.createdAt.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' })} on this plot. Evidence scores out of 100.`, `এই জমির ${previous.createdAt.toLocaleDateString('bn-BD', { timeZone: 'Asia/Dhaka' })} তারিখের সাথে তুলনা। প্রমাণের স্কোর ১০০-তে।`)}</p>
          {compareScans(previous, scan).map((c) => (
            <p key={c.label} className="m-0 flex justify-between text-[14px]">
              <span>{t<string>(c.label, ({ Disease: 'রোগ', 'Smoke or chemical': 'ধোঁয়া বা রাসায়নিক', 'Heavy metal': 'ভারী ধাতু' } as Record<string, string>)[c.label] ?? c.label)}</span>
              <span className="mono">{num(lang, c.from)} → {num(lang, c.to)} {c.trend === 'up' ? t('▲ rising', '▲ বাড়ছে') : c.trend === 'down' ? t('▼ falling', '▼ কমছে') : t('steady', 'একই আছে')}</span>
            </p>
          ))}
        </section>
      )}
      <WhyPanel verdict={verdict} sources={sources} lang={lang} />
      {second && <SecondOpinionCard opinion={second} lang={lang} />}
      {stages && stages.length > 0 && (
        <section className="card grid gap-1">
          <h2 className="m-0 text-[1.1rem] font-semibold">{t('How this result was made', 'ফলাফলটি যেভাবে তৈরি')}</h2>
          {[...stages].sort((a, b) => b.ms - a.ms).map((s) => <p key={s.name} className="m-0 flex justify-between text-[14px]"><span>{engineText(lang, s.name)}{s.name === 'Photo analysis' && photoCached ? t(' (reused from an earlier scan of this photo)', ' (একই ছবির আগের বিশ্লেষণ ব্যবহার করা হয়েছে)') : ''}</span><span className="mono">{num(lang, s.ms)} {t('ms', 'মিলিসেকেন্ড')}</span></p>)}
          {photoModel && <p className="m-0 text-[14px]">{photoModel === visionModels()[0]
            ? t(`Photo read by ${photoModel}.`, `ছবি পড়েছে ${photoModel}।`)
            : t(`The main photo model did not answer, so a backup (${photoModel}) read the photo. Our measured accuracy is for the main model only.`, `মূল ছবি-মডেল উত্তর দেয়নি, তাই বিকল্প মডেল (${photoModel}) ছবিটি পড়েছে। আমাদের মাপা নির্ভুলতা শুধু মূল মডেলের।`)}</p>}
          {weatherAt && <p className="m-0 text-[14px]">{weatherStamp(weatherAt, scan.createdAt, lang).text}</p>}
          <p className="m-0 text-[13px] text-[var(--ink-3)]">{t('Steps ran at the same time where they could, so the times do not add up to the total wait.', 'কিছু ধাপ একসাথে চলেছে, তাই সময়গুলোর যোগফল মোট অপেক্ষা নয়।')}</p>
        </section>
      )}
      {replay && <PlumeMap replay={replay} lang={lang} />}
      {scan.verifiedAt && scan.officerCause
        ? <p className="card m-0 text-[14px]">{t('An agriculture officer confirmed this on', 'কৃষি কর্মকর্তা নিশ্চিত করেছেন')} {scan.verifiedAt.toISOString().slice(0, 10)}: {lang === 'bn' ? ({ biotic: 'ফসলের রোগ', abiotic: 'ধোঁয়া বা রাসায়নিকের ক্ষতি', heavy_metal: 'ভারী ধাতু', healthy: 'ফসল সুস্থ ছিল', unclear: 'কর্মকর্তা বলতে পারেননি' } as Record<string, string>)[scan.officerCause] ?? scan.officerCause : ({ biotic: 'crop disease', abiotic: 'smoke or chemical damage', heavy_metal: 'heavy metal', healthy: 'the crop looked healthy', unclear: 'the officer could not tell' } as Record<string, string>)[scan.officerCause] ?? scan.officerCause}{t('. · কৃষি কর্মকর্তা নিশ্চিত করেছেন', '।')}</p>
        : <OutcomeForm scanId={scan.id} current={scan.officerCause} lang={lang} />}
      <DeleteButton url={`/api/scans/${scan.id}`} label={t('Delete this scan', 'স্ক্যানটি মুছুন')} question={t('Delete this scan, its photo and its reports? · স্ক্যানটি মুছবেন?', 'স্ক্যান, ছবি ও প্রতিবেদন মুছবেন?')} />
      <div className="flex flex-wrap gap-3">
        <Link href="/scan" className="btn-primary no-underline">{t('New scan', 'নতুন পরীক্ষা')}</Link>
        <a href={`/api/scans/${scan.id}/report`} className="btn-secondary no-underline">{t('Evidence report (PDF)', 'প্রমাণ প্রতিবেদন (PDF)')}</a>
        {canComplain(scan) && <Link href={`/scan/${scan.id}/complaint`} className="btn-secondary no-underline">{t('Complaint letter · অভিযোগপত্র', 'অভিযোগপত্র')}</Link>}
        <Link href="/dashboard" className="btn-ghost no-underline">{t('Dashboard', 'ড্যাশবোর্ড')}</Link>
      </div>
    </div>
  )
}
