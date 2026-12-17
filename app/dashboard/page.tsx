import { stake } from '@/lib/engine/stake'
import Link from 'next/link'
import ConditionTiles from '../components/ConditionTiles'
import SprayLog from '../components/SprayLog'
import AreaMap, { type MapPlot } from '../components/AreaMap'
import WaterReportForm from '../components/WaterReportForm'
import { signalsNearPlot } from '@/lib/services/neighbours'
import { canReport, CATEGORY_NAME, SEVERITY_NAME, type Category } from '@/lib/services/fieldSchema'
import PlotRiskCard from '../components/PlotRiskCard'
import { plotRisk } from '@/lib/engine/plotRisk'
import { weatherStamp } from '@/lib/engine/weatherStamp'
import { plumesNow } from '@/lib/engine/plumesNow'
import type { Point } from '@/lib/engine/polygon'
import VoiceAsk from '../components/VoiceAsk'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { EXPOSURE } from '@/lib/engine/thresholds'
import { plotConditions, plotFacts } from '@/lib/services/conditions'
import { plotPlan } from '@/lib/engine/plotPlan'
import { passage } from '@/lib/rag/search'
import { distanceKm } from '@/lib/engine/geo'
import { dhakaDay } from '@/lib/engine/time'
import { summariseHistory } from '@/lib/engine/history'
import { alertsNearPlot } from '@/lib/services/dealer'
import { engineText } from '@/lib/i18n/engine'
import { getLang } from '@/lib/i18n/server'
import { dateLocale, num, pick, type Lang } from '@/lib/i18n/text'

export const metadata = { title: 'Dashboard' }

const CAUSE_BN: Record<string, string> = { biotic: 'ফসলের রোগ', abiotic: 'ধোঁয়া বা রাসায়নিক', heavy_metal: 'ভারী ধাতু', unknown: 'নিশ্চিত নই' }
const RISK_BN = { blast: 'ব্লাস্ট', sheath_blight: 'খোলপোড়া' }
const causeName = (lang: Lang, c: string) => (lang === 'bn' ? CAUSE_BN[c] : CAUSE[c]) ?? c
const RISK_NAME = { blast: 'Blast (ব্লাস্ট)', sheath_blight: 'Sheath blight (খোলপোড়া)' }
const CAUSE: Record<string, string> = { biotic: 'Crop disease', abiotic: 'Smoke or chemical', heavy_metal: 'Heavy metal', unknown: 'Not sure' }
const when = (iso: string | Date, lang: Lang) => new Date(iso).toLocaleString(dateLocale(lang), { timeZone: 'Asia/Dhaka', weekday: 'short', hour: '2-digit', minute: '2-digit' })

const TREND = {
  rising: 'Smoke, chemical or metal signs are getting stronger in the latest scans. · সাম্প্রতিক স্ক্যানে ধোঁয়া/রাসায়নিক/ধাতুর লক্ষণ বাড়ছে',
  falling: 'Those signs are getting weaker in the latest scans. · লক্ষণ কমছে',
  steady: 'No clear change in the latest scans. · স্পষ্ট পরিবর্তন নেই',
  unknown: 'Four or more scans are needed to show a trend. · প্রবণতা দেখাতে অন্তত চারটি স্ক্যান লাগে',
} as const

async function PlotHistory({ farmId, lang }: { farmId: string; lang: Lang }) {
  const t = pick(lang)
  const scans = await db.scan.findMany({ where: { farmId }, select: { createdAt: true, primaryCause: true, abioticScore: true, metalScore: true, abstained: true } })
  if (scans.length === 0) return null
  const h = summariseHistory(scans, new Date())
  return (
    <section className="card grid gap-1">
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('Scan history for this plot · এই জমির স্ক্যানের ইতিহাস', 'এই জমির স্ক্যানের ইতিহাস')}</h2>
      <p className="m-0 text-[14px]">{t(`${h.total} scan${h.total === 1 ? '' : 's'}`, `${num(lang, h.total)}টি স্ক্যান`)}: {Object.entries(h.byCause).map(([c, n]) => `${causeName(lang, c)} ${num(lang, n)}`).join(', ')}{t('.', '।')}</p>
      <p className="m-0 text-[14px]">{lang === 'bn' ? TREND[h.trend].split(' · ')[1] : TREND[h.trend]}</p>
      {h.repeatedPattern && <p className="m-0 text-[14px] font-medium">{t('Smoke or metal signs showed up three or more times in 30 days. Tell your agriculture officer and keep the PDF reports. · ৩০ দিনে তিনবার বা বেশি; কৃষি কর্মকর্তাকে জানান', '৩০ দিনে তিনবার বা বেশি ধোঁয়া বা ধাতুর লক্ষণ দেখা গেছে। কৃষি কর্মকর্তাকে জানান এবং PDF প্রতিবেদনগুলো রাখুন।')}</p>}
    </section>
  )
}

const AREA_ADVICE: Record<string, { en: string; bn: string }> = {
  abiotic: { en: 'Before buying any spray, check whether your weeds and the side facing the source show the same burn.', bn: 'স্প্রে কেনার আগে দেখুন আগাছা ও উৎসের দিকের পাশে একই পোড়া আছে কিনা।' },
  biotic: { en: 'Walk your plot and look for spots that spread from plant to plant. Ask the agriculture officer before treating.', bn: 'জমি ঘুরে দেখুন দাগ গাছ থেকে গাছে ছড়াচ্ছে কিনা। চিকিৎসার আগে কৃষি কর্মকর্তাকে জিজ্ঞেস করুন।' },
  heavy_metal: { en: 'Consider a water or soil test, and enter the result on your plot page.', bn: 'পানি বা মাটি পরীক্ষার কথা ভাবুন, ফল জমির পাতায় লিখুন।' },
}

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000)

async function StakeCard({ farm, lang }: { lang: Lang } & { farm: { id: string; pricePerMaund: number | null; expectedMaund: number | null; sprayCostBdt: number | null } }) {
  const blockedScans = await db.scan.count({ where: { farmId: farm.id, spraySuppressed: true, isDemoData: false, createdAt: { gte: daysAgo(90) } } })
  const s = stake({ ...farm, blockedScans })
  const t = pick(lang)
  const taka = (n: number) => (lang === 'bn' ? `${n.toLocaleString('bn-BD')} টাকা` : `BDT ${n.toLocaleString('en-IN')}`)
  return (
    <section className="card grid gap-1">
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('Money at stake · টাকার হিসাব', 'টাকার হিসাব')}</h2>
      {s.cropValue === null
        ? <p className="m-0 text-[14px]">{t('Add your price and expected yield under “Edit this plot” to see what this crop is worth. · দাম ও ফলন যোগ করুন', 'ফসলের দাম জানতে “জমির তথ্য বদলান”-এ দাম ও ফলন যোগ করুন।')}</p>
        : <p className="m-0 text-[14px]">{t('This crop is worth about', 'আপনার দেওয়া দাম ও ফলনে এই ফসলের মূল্য প্রায়')} <strong>{taka(s.cropValue)}</strong>{t(', from your price and yield.', '।')}</p>}
      {s.sprayNotBought !== null && <p className="m-0 text-[14px]">{t(`The app advised against spraying ${s.blockedScans} time${s.blockedScans === 1 ? '' : 's'} in 90 days: up to`, `৯০ দিনে অ্যাপ ${num(lang, s.blockedScans)} বার স্প্রে না করতে বলেছে: প্রতিবার স্প্রে করলে সর্বোচ্চ`)} <strong>{taka(s.sprayNotBought)}</strong> {t('of spray not bought, if you would have sprayed each time.', 'এর ওষুধ কিনতে হয়নি।')}</p>}
    </section>
  )
}

const SOURCE_NAME: Record<string, [string, string]> = { canal: ['canal', 'খাল'], river: ['river', 'নদী'], pond: ['pond', 'পুকুর'], other: ['other water', 'অন্য পানি'] }

async function AreaAlerts({ farm, userId, lang }: { farm: { id: string; lat: number; lng: number }; userId: string; lang: Lang }) {
  const t = pick(lang)
  const [{ clusters, includesDemo }, { spray, water, field }] = await Promise.all([alertsNearPlot(farm), signalsNearPlot(userId, farm)])
  return (
    <section className="card grid gap-1.5">
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('Nearby this week · আশপাশে এই সপ্তাহে', 'আশপাশে এই সপ্তাহে')}</h2>
      {spray && <p className="alert alert-info m-0">{t(`A neighbouring plot reported spraying ${spray.hoursAgo < 1 ? 'within the last hour' : `about ${spray.hoursAgo} hour${spray.hoursAgo === 1 ? '' : 's'} ago`}. Wind can carry it: look at your crop before blaming disease.`, `পাশের একটি জমিতে ${spray.hoursAgo < 1 ? 'গত এক ঘণ্টার মধ্যে' : `প্রায় ${num(lang, spray.hoursAgo)} ঘণ্টা আগে`} স্প্রে করা হয়েছে। বাতাসে ওষুধ আসতে পারে: রোগ ভাবার আগে ফসল দেখুন।`)}</p>}
      {water.map((w) => {
        const [en, bn] = SOURCE_NAME[w.source] ?? SOURCE_NAME.other
        const seen = [w.colour && t('changed colour', 'রং বদল'), w.odour && t('bad smell', 'দুর্গন্ধ'), w.fishKill && t('dead fish', 'মাছ মরা')].filter(Boolean).join(', ')
        return <p key={w.source} className="alert alert-info m-0">{t(`Polluted ${en} reported within ${w.withinKm} km (${w.reports} report${w.reports === 1 ? '' : 's'}): ${seen}. Unverified; check the water before using it.`, `${num(lang, w.withinKm)} কিমির মধ্যে ${bn} দূষণের খবর (${num(lang, w.reports)}টি): ${seen}। যাচাই হয়নি; পানি ব্যবহারের আগে দেখে নিন।`)}</p>
      })}
      {field.map((f) => {
        const at = lang === 'bn' ? 1 : 0
        const what = `${CATEGORY_NAME[f.category as Category]?.[at] ?? f.category}, ${SEVERITY_NAME[f.severity - 1]?.[at]}`
        return <p key={`${f.category}${f.at.getTime()}`} className="alert alert-info m-0">{t(`Approved field report within ${f.withinKm} km: ${what} (${f.daysAgo === 0 ? 'today' : `${f.daysAgo} day${f.daysAgo === 1 ? '' : 's'} ago`}).`, `${num(lang, f.withinKm)} কিমির মধ্যে অনুমোদিত মাঠ প্রতিবেদন: ${what} (${f.daysAgo === 0 ? 'আজ' : `${num(lang, f.daysAgo)} দিন আগে`})।`)}</p>
      })}
      {clusters.length === 0
        ? <p className="m-0 text-[14px]">{t('No cluster of matching reports within 5 km. · ৫ কিমির মধ্যে একই ধরনের অনেক রিপোর্ট নেই', '৫ কিমির মধ্যে একই ধরনের অনেক রিপোর্ট নেই।')}</p>
        : clusters.map((c) => (
          <div key={`${c.cause}${c.lat}${c.lng}`} className="grid gap-0.5 text-[14px]">
            <p className="m-0 font-medium">{t(`${c.count} scans pointing to ${CAUSE[c.cause]?.toLowerCase() ?? c.cause}, about ${c.km} km away`, `প্রায় ${num(lang, c.km, c.km % 1 ? 1 : 0)} কিমি দূরে ${num(lang, c.count)}টি স্ক্যানে ${causeName(lang, c.cause)}`)}</p>
            {AREA_ADVICE[c.cause] && <p className="m-0">{AREA_ADVICE[c.cause].bn}</p>}
            {lang === 'en' && AREA_ADVICE[c.cause] && <p className="m-0 text-[13px] text-[var(--ink-3)]">{AREA_ADVICE[c.cause].en}</p>}
          </div>
        ))}
      <WaterReportForm farmId={farm.id} lang={lang} />
      <p className="m-0 text-[12px] text-[var(--ink-3)]">{t("From other farms' shared scans, without names. A cluster is 5 or more matching scans within 5 km in 7 days.", 'অন্য জমির ভাগ করা স্ক্যান থেকে, নাম ছাড়া। ৭ দিনে ৫ কিমির মধ্যে ৫টি বা বেশি মিল থাকলে গুচ্ছ ধরা হয়।')}{includesDemo ? t(' Includes labelled demo data.', ' এর মধ্যে ডেমো তথ্যও আছে।') : ''}</p>
    </section>
  )
}

type Farm = Awaited<ReturnType<typeof db.farm.findMany>>[number]

async function PlotConditions({ farm, farms, lang }: { farm: Farm; farms: Farm[]; lang: Lang }) {
  const t = pick(lang)
  const now = new Date()
  const conditions = await plotConditions(farm, now)
  const { weather, sources, exposure, current, window, risk } = conditions
  const [facts, signals] = await Promise.all([plotFacts(farm, conditions), signalsNearPlot(farm.userId, farm)])
  const plan = plotPlan(facts)
  const distances = Object.values(facts.nearestKm)
  const indicator = plotRisk({
    exposure: facts.exposureLevel,
    nearestSourceKm: distances.length ? Math.min(...distances) : null,
    waterTest: facts.waterTest ?? null,
    canalContaminated: farm.canalContaminated,
    waterReported: signals.water,
    arsenicRisk: facts.arsenicRisk,
    soilPh: farm.soilPh,
    diseaseDays: weather.hours.length ? Math.max(...risk.map((r) => r.past)) : null,
    worstReport: signals.field[0]?.severity ?? 0,
  })
  if (!current) return <p className="card">{t('Weather is unavailable right now. · আবহাওয়ার তথ্য পাওয়া যাচ্ছে না', 'আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না।')}</p>
  const today = dhakaDay(now)
  const next = window.find((h) => h.safe)

  return (
    <>
      <ConditionTiles
        lang={lang}
        temperature={Math.round(current.temperatureC)} humidity={Math.round(current.humidity)} precipitationMm={current.precipitationMm}
        windSpeedKmh={Math.round(current.speedKmh)} windFromDeg={Math.round(current.fromDeg)}
        maxTemperature={Math.round(Math.max(...weather.hours.filter((h) => dhakaDay(h.time) === today).map((h) => h.temperatureC)))}
        plumesActive={exposure.sources.length}
        exposureLevel={exposure.level}
        sourcesMonitored={sources.filter((s) => distanceKm(s, farm) <= EXPOSURE.maxDistanceKm).length}
      />
      {weather.fetchedAt && (() => {
        const stamp = weatherStamp(weather.fetchedAt, now, lang)
        return <p role={stamp.stale ? 'alert' : undefined} className={stamp.stale ? 'alert alert-info m-0' : 'm-0 text-[13px] text-[var(--ink-3)]'}>{stamp.text}</p>
      })()}
      <PlotRiskCard risk={indicator} lang={lang} />
      <AreaMap
        lang={lang}
        selected={farm.id}
        plots={farms.map((f): MapPlot => ({ id: f.id, name: f.name, at: [f.lat, f.lng], boundary: f.boundary as Point[] | null }))}
        sites={plumesNow(farm, sources.map((s) => ({ id: s.id, name: s.name, type: s.type, lat: s.lat, lng: s.lng, coneDeg: s.coneDeg, activeMonths: s.activeMonths })), current.fromDeg, now)}
        windFromDeg={current.fromDeg}
      />
      <section id="spray" className="card grid scroll-mt-20 gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Spray weather, next 48 hours · স্প্রে করার আবহাওয়া', 'আগামী ৪৮ ঘণ্টায় স্প্রে করার আবহাওয়া')}</h2>
        <p className="m-0 text-[14px]">
          {next ? t(`Weather first allows spraying: ${when(next.time, lang)}. Only spray if a confirmed problem needs it.`, `আবহাওয়া প্রথম অনুকূল: ${when(next.time, lang)}। নিশ্চিত সমস্যা থাকলেই কেবল স্প্রে করুন।`)
            : t(`No suitable time: ${window[0]?.reason ?? 'no daylight hours in the forecast'}.`, `উপযুক্ত সময় নেই: ${engineText(lang, window[0]?.reason ?? 'no daylight hours in the forecast')}।`)}
        </p>
        <div className="flex gap-0.5" role="img" aria-label={t(`${window.filter((h) => h.safe).length} of ${window.length} daylight hours suitable`, `দিনের ${num(lang, window.length)} ঘণ্টার ${num(lang, window.filter((h) => h.safe).length)} ঘণ্টা উপযুক্ত`)}>
          {window.map((h) => <span key={h.time} title={`${when(h.time, lang)}: ${h.reason ? engineText(lang, h.reason) : t('suitable', 'উপযুক্ত')}`} className="h-6 flex-1 rounded-sm" style={{ background: h.safe ? 'var(--safe)' : 'var(--line-strong)' }} />)}
        </div>
        <SprayLog farmId={farm.id} lang={lang} />
      </section>
      <section className="card grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Plan for this plot · এই জমির জন্য করণীয়', 'এই জমির জন্য করণীয়')}</h2>
        {plan.length === 0 ? <p className="m-0 text-[14px]">{t('Nothing to test from what we know. Keep the plot details up to date.', 'জানা তথ্যে পরীক্ষা করার কিছু নেই। জমির তথ্য হালনাগাদ রাখুন।')}</p> : (
          <ol className="m-0 grid gap-2 pl-5 text-[14px]">
            {plan.map((item) => (
              <li key={item.id}>
                <p className="m-0">{item.bn}</p>
                {lang === 'en' && <p className="m-0 text-[13px] text-[var(--ink-3)]">{item.en}</p>}
                <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('Based on:', 'সূত্র:')} {item.sources.map((id) => passage(id)).map((p, i) => p && (
                  <span key={p.id}>{i > 0 && '; '}{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.source}</a> : p.source}</span>
                ))}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="card grid gap-1">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Disease weather · রোগের অনুকূল আবহাওয়া', 'রোগের অনুকূল আবহাওয়া')}</h2>
        <ul className="m-0 list-none p-0 text-[14px]">
          {risk.map((r) => <li key={r.disease}>{t(`${RISK_NAME[r.disease]}: ${r.past} of the past 7 days, ${r.ahead} of the next 3 · গত ৭ দিনে ${r.past}, আগামী ৩ দিনে ${r.ahead}`, `${RISK_BN[r.disease]}: গত ৭ দিনে ${num(lang, r.past)}, আগামী ৩ দিনে ${num(lang, r.ahead)}`)}</li>)}
        </ul>
        <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('Days with at least 8 very humid hours in the usual temperature range. A rule of thumb, not a disease forecast.', 'যেসব দিনে স্বাভাবিক তাপমাত্রায় অন্তত ৮ ঘণ্টা খুব আর্দ্র ছিল। এটি মোটা দাগের হিসাব, রোগের পূর্বাভাস নয়।')}</p>
      </section>
    </>
  )
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ farm?: string }> }) {
  const session = await requireSession()
  const lang = await getLang()
  const t = pick(lang)
  const [farms, scans] = await Promise.all([
    db.farm.findMany({ where: { userId: session.userId }, orderBy: { name: 'asc' } }),
    db.scan.findMany({ where: { userId: session.userId }, orderBy: { createdAt: 'desc' }, take: 8, include: { farm: true } }),
  ])
  const selected = (await searchParams).farm
  const farm = farms.find((f) => f.id === selected) ?? farms[0]

  return (
    <div className="container-x grid gap-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">{t('Hello,', 'স্বাগতম,')} {session.name}</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/scan" className="btn-primary no-underline">{t('New scan', 'নতুন পরীক্ষা')}</Link>
          <Link href="/survey" className="btn-ghost no-underline">{t('Weekly survey', 'সাপ্তাহিক জরিপ')}</Link>
          <Link href="/farm/setup" className="btn-ghost no-underline">{t('Add plot', 'জমি যোগ করুন')}</Link>
          {canReport(session.role) && <Link href="/field" className="btn-ghost no-underline">{t('Field reports', 'মাঠ প্রতিবেদন')}</Link>}
          {session.role === 'officer' && <Link href="/officer" className="btn-ghost no-underline">{t('Scans to confirm', 'যাচাইয়ের স্ক্যান')}</Link>}
          {(session.role === 'dealer' || session.role === 'admin') && <Link href="/dealer" className="btn-ghost no-underline">{t('Area dashboard', 'এলাকার ড্যাশবোর্ড')}</Link>}
        </div>
      </header>
      <VoiceAsk farmId={farm?.id} lang={lang} />
      {!farm ? <p className="card">{t('Register a plot to start. · শুরু করতে একটি জমি যোগ করুন', 'শুরু করতে একটি জমি যোগ করুন।')}</p> : (
        <>
          <nav aria-label={t('Plots', 'জমিগুলো')} className="flex flex-wrap gap-2">
            {farms.map((f) => <Link key={f.id} href={`/dashboard?farm=${f.id}`} aria-current={f.id === farm.id ? 'page' : undefined} className={`${f.id === farm.id ? 'btn-secondary' : 'btn-ghost'} no-underline`}>{f.name}</Link>)}
          </nav>
          <p className="m-0 flex flex-wrap gap-4 text-[14px]">
            <Link href={`/farm/${farm.id}`}>{t('Edit this plot · জমির তথ্য বদলান', 'জমির তথ্য বদলান')}</Link>
            <Link href={`/farm/${farm.id}/note`}>{t('Note for the officer · কর্মকর্তার জন্য নোট', 'কর্মকর্তার জন্য নোট')}</Link>
          </p>
          <PlotConditions farm={farm} farms={farms} lang={lang} />
          <PlotHistory farmId={farm.id} lang={lang} />
          <AreaAlerts farm={farm} userId={session.userId} lang={lang} />
          <StakeCard farm={farm} lang={lang} />
          <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('Pollution sources: kilns, chimneys and industrial land mapped by © OpenStreetMap contributors. A mapped site may not be operating.', 'দূষণ উৎস: © OpenStreetMap-এ চিহ্নিত ইটভাটা, চিমনি ও শিল্প এলাকা। চিহ্নিত স্থাপনা চালু নাও থাকতে পারে।')}</p>
        </>
      )}
      <section className="grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Recent scans', 'সাম্প্রতিক স্ক্যান')}</h2>
        {scans.length === 0 && <p className="m-0 text-[14px] text-[var(--ink-3)]">{t('No scans yet. See the', 'এখনো কোনো স্ক্যান নেই। দেখুন')} <Link href="/demo">{t('sample scenarios', 'নমুনা উদাহরণ')}</Link>{t('.', '।')}</p>}
        {scans.map((s) => (
          <Link key={s.id} href={`/scan/${s.id}`} className="card card-sm flex justify-between gap-3 no-underline">
            <span>{causeName(lang, s.primaryCause)} · {s.farm.name}</span>
            <span className="text-[13px] text-[var(--ink-3)]">{when(s.createdAt, lang)}</span>
          </Link>
        ))}
      </section>
    </div>
  )
}
