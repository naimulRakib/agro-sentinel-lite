import { stake } from '@/lib/engine/stake'
import Link from 'next/link'
import ConditionTiles from '../components/ConditionTiles'
import SprayLog from '../components/SprayLog'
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

export const metadata = { title: 'Dashboard' }

const RISK_NAME = { blast: 'Blast (ব্লাস্ট)', sheath_blight: 'Sheath blight (খোলপোড়া)' }
const CAUSE: Record<string, string> = { biotic: 'Crop disease', abiotic: 'Smoke or chemical', heavy_metal: 'Heavy metal', unknown: 'Not sure' }
const when = (iso: string | Date) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', hour: '2-digit', minute: '2-digit' })

const TREND = {
  rising: 'Smoke, chemical or metal signs are getting stronger in the latest scans. · সাম্প্রতিক স্ক্যানে ধোঁয়া/রাসায়নিক/ধাতুর লক্ষণ বাড়ছে',
  falling: 'Those signs are getting weaker in the latest scans. · লক্ষণ কমছে',
  steady: 'No clear change in the latest scans. · স্পষ্ট পরিবর্তন নেই',
  unknown: 'Four or more scans are needed to show a trend. · প্রবণতা দেখাতে অন্তত চারটি স্ক্যান লাগে',
} as const

async function PlotHistory({ farmId }: { farmId: string }) {
  const scans = await db.scan.findMany({ where: { farmId }, select: { createdAt: true, primaryCause: true, abioticScore: true, metalScore: true, abstained: true } })
  if (scans.length === 0) return null
  const h = summariseHistory(scans, new Date())
  return (
    <section className="card grid gap-1">
      <h2 className="m-0 text-[1.1rem] font-semibold">Scan history for this plot · এই জমির স্ক্যানের ইতিহাস</h2>
      <p className="m-0 text-[14px]">{h.total} scan{h.total === 1 ? '' : 's'}: {Object.entries(h.byCause).map(([c, n]) => `${CAUSE[c] ?? c} ${n}`).join(', ')}.</p>
      <p className="m-0 text-[14px]">{TREND[h.trend]}</p>
      {h.repeatedPattern && <p className="m-0 text-[14px] font-medium">Smoke or metal signs showed up three or more times in 30 days. Tell your agriculture officer and keep the PDF reports. · ৩০ দিনে তিনবার বা বেশি; কৃষি কর্মকর্তাকে জানান</p>}
    </section>
  )
}

const AREA_ADVICE: Record<string, { en: string; bn: string }> = {
  abiotic: { en: 'Before buying any spray, check whether your weeds and the side facing the source show the same burn.', bn: 'স্প্রে কেনার আগে দেখুন আগাছা ও উৎসের দিকের পাশে একই পোড়া আছে কিনা।' },
  biotic: { en: 'Walk your plot and look for spots that spread from plant to plant. Ask the agriculture officer before treating.', bn: 'জমি ঘুরে দেখুন দাগ গাছ থেকে গাছে ছড়াচ্ছে কিনা। চিকিৎসার আগে কৃষি কর্মকর্তাকে জিজ্ঞেস করুন।' },
  heavy_metal: { en: 'Consider a water or soil test, and enter the result on your plot page.', bn: 'পানি বা মাটি পরীক্ষার কথা ভাবুন, ফল জমির পাতায় লিখুন।' },
}

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000)

async function StakeCard({ farm }: { farm: { id: string; pricePerMaund: number | null; expectedMaund: number | null; sprayCostBdt: number | null } }) {
  const blockedScans = await db.scan.count({ where: { farmId: farm.id, spraySuppressed: true, isDemoData: false, createdAt: { gte: daysAgo(90) } } })
  const s = stake({ ...farm, blockedScans })
  const taka = (n: number) => `BDT ${n.toLocaleString('en-IN')}`
  return (
    <section className="card grid gap-1">
      <h2 className="m-0 text-[1.1rem] font-semibold">Money at stake · টাকার হিসাব</h2>
      {s.cropValue === null
        ? <p className="m-0 text-[14px]">Add your price and expected yield under &ldquo;Edit this plot&rdquo; to see what this crop is worth. · দাম ও ফলন যোগ করুন</p>
        : <p className="m-0 text-[14px]">This crop is worth about <strong>{taka(s.cropValue)}</strong>, from your price and yield.</p>}
      {s.sprayNotBought !== null && <p className="m-0 text-[14px]">The app advised against spraying {s.blockedScans} time{s.blockedScans === 1 ? '' : 's'} in 90 days: up to <strong>{taka(s.sprayNotBought)}</strong> of spray not bought, if you would have sprayed each time.</p>}
    </section>
  )
}

async function AreaAlerts({ farm }: { farm: { id: string; lat: number; lng: number } }) {
  const { clusters, includesDemo } = await alertsNearPlot(farm)
  return (
    <section className="card grid gap-1.5">
      <h2 className="m-0 text-[1.1rem] font-semibold">Nearby this week · আশপাশে এই সপ্তাহে</h2>
      {clusters.length === 0
        ? <p className="m-0 text-[14px]">No cluster of matching reports within 5 km. · ৫ কিমির মধ্যে একই ধরনের অনেক রিপোর্ট নেই</p>
        : clusters.map((c) => (
          <div key={`${c.cause}${c.lat}${c.lng}`} className="grid gap-0.5 text-[14px]">
            <p className="m-0 font-medium">{c.count} scans pointing to {CAUSE[c.cause]?.toLowerCase() ?? c.cause}, about {c.km} km away</p>
            {AREA_ADVICE[c.cause] && <p className="m-0">{AREA_ADVICE[c.cause].bn}</p>}
            {AREA_ADVICE[c.cause] && <p className="m-0 text-[13px] text-[var(--ink-3)]">{AREA_ADVICE[c.cause].en}</p>}
          </div>
        ))}
      <p className="m-0 text-[12px] text-[var(--ink-3)]">From other farms&apos; shared scans, without names. A cluster is 5 or more matching scans within 5 km in 7 days.{includesDemo ? ' Includes labelled demo data.' : ''}</p>
    </section>
  )
}

type Farm = Awaited<ReturnType<typeof db.farm.findMany>>[number]

async function PlotConditions({ farm }: { farm: Farm }) {
  const now = new Date()
  const conditions = await plotConditions(farm, now)
  const { weather, sources, exposure, current, window, risk } = conditions
  const plan = plotPlan(await plotFacts(farm, conditions))
  if (!current) return <p className="card">Weather is unavailable right now. · আবহাওয়ার তথ্য পাওয়া যাচ্ছে না</p>
  const today = dhakaDay(now)
  const next = window.find((h) => h.safe)

  return (
    <>
      <ConditionTiles
        temperature={Math.round(current.temperatureC)} humidity={Math.round(current.humidity)} precipitationMm={current.precipitationMm}
        windSpeedKmh={Math.round(current.speedKmh)} windFromDeg={Math.round(current.fromDeg)}
        maxTemperature={Math.round(Math.max(...weather.hours.filter((h) => dhakaDay(h.time) === today).map((h) => h.temperatureC)))}
        plumesActive={exposure.sources.length}
        exposureLevel={exposure.level}
        sourcesMonitored={sources.filter((s) => distanceKm(s, farm) <= EXPOSURE.maxDistanceKm).length}
      />
      <section id="spray" className="card grid scroll-mt-20 gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">Spray weather, next 48 hours · স্প্রে করার আবহাওয়া</h2>
        <p className="m-0 text-[14px]">
          {next ? `Weather first allows spraying: ${when(next.time)}. Only spray if a confirmed problem needs it.`
            : `No suitable time: ${window[0]?.reason ?? 'no daylight hours in the forecast'}.`}
        </p>
        <div className="flex gap-0.5" role="img" aria-label={`${window.filter((h) => h.safe).length} of ${window.length} daylight hours suitable`}>
          {window.map((h) => <span key={h.time} title={`${when(h.time)}: ${h.reason ?? 'suitable'}`} className="h-6 flex-1 rounded-sm" style={{ background: h.safe ? 'var(--safe)' : 'var(--line-strong)' }} />)}
        </div>
        <SprayLog farmId={farm.id} />
      </section>
      <section className="card grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">Plan for this plot · এই জমির জন্য করণীয়</h2>
        {plan.length === 0 ? <p className="m-0 text-[14px]">Nothing to test from what we know. Keep the plot details up to date.</p> : (
          <ol className="m-0 grid gap-2 pl-5 text-[14px]">
            {plan.map((item) => (
              <li key={item.id}>
                <p className="m-0">{item.bn}</p>
                <p className="m-0 text-[13px] text-[var(--ink-3)]">{item.en}</p>
                <p className="m-0 text-[12px] text-[var(--ink-3)]">Based on: {item.sources.map((id) => passage(id)).map((p, i) => p && (
                  <span key={p.id}>{i > 0 && '; '}{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.source}</a> : p.source}</span>
                ))}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="card grid gap-1">
        <h2 className="m-0 text-[1.1rem] font-semibold">Disease weather · রোগের অনুকূল আবহাওয়া</h2>
        <ul className="m-0 list-none p-0 text-[14px]">
          {risk.map((r) => <li key={r.disease}>{RISK_NAME[r.disease]}: {r.past} of the past 7 days, {r.ahead} of the next 3 · গত ৭ দিনে {r.past}, আগামী ৩ দিনে {r.ahead}</li>)}
        </ul>
        <p className="m-0 text-[12px] text-[var(--ink-3)]">Days with at least 8 very humid hours in the usual temperature range. A rule of thumb, not a disease forecast.</p>
      </section>
    </>
  )
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ farm?: string }> }) {
  const session = await requireSession()
  const [farms, scans] = await Promise.all([
    db.farm.findMany({ where: { userId: session.userId }, orderBy: { name: 'asc' } }),
    db.scan.findMany({ where: { userId: session.userId }, orderBy: { createdAt: 'desc' }, take: 8, include: { farm: true } }),
  ])
  const selected = (await searchParams).farm
  const farm = farms.find((f) => f.id === selected) ?? farms[0]

  return (
    <div className="container-x grid gap-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Hello, {session.name}</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/scan" className="btn-primary no-underline">New scan</Link>
          <Link href="/survey" className="btn-ghost no-underline">Weekly survey</Link>
          <Link href="/farm/setup" className="btn-ghost no-underline">Add plot</Link>
          {session.role === 'officer' && <Link href="/officer" className="btn-ghost no-underline">Scans to confirm</Link>}
          {(session.role === 'dealer' || session.role === 'admin') && <Link href="/dealer" className="btn-ghost no-underline">Area dashboard</Link>}
        </div>
      </header>
      <VoiceAsk farmId={farm?.id} />
      {!farm ? <p className="card">Register a plot to start. · শুরু করতে একটি জমি যোগ করুন</p> : (
        <>
          <nav aria-label="Plots" className="flex flex-wrap gap-2">
            {farms.map((f) => <Link key={f.id} href={`/dashboard?farm=${f.id}`} aria-current={f.id === farm.id ? 'page' : undefined} className={`${f.id === farm.id ? 'btn-secondary' : 'btn-ghost'} no-underline`}>{f.name}</Link>)}
          </nav>
          <p className="m-0 flex flex-wrap gap-4 text-[14px]">
            <Link href={`/farm/${farm.id}`}>Edit this plot · জমির তথ্য বদলান</Link>
            <Link href={`/farm/${farm.id}/note`}>Note for the officer · কর্মকর্তার জন্য নোট</Link>
          </p>
          <PlotConditions farm={farm} />
          <PlotHistory farmId={farm.id} />
          <AreaAlerts farm={farm} />
          <StakeCard farm={farm} />
          <p className="m-0 text-[12px] text-[var(--ink-3)]">Pollution sources: kilns, chimneys and industrial land mapped by © OpenStreetMap contributors. A mapped site may not be operating.</p>
        </>
      )}
      <section className="grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">Recent scans</h2>
        {scans.length === 0 && <p className="m-0 text-[14px] text-[var(--ink-3)]">No scans yet. See the <Link href="/demo">sample scenarios</Link>.</p>}
        {scans.map((s) => (
          <Link key={s.id} href={`/scan/${s.id}`} className="card card-sm flex justify-between gap-3 no-underline">
            <span>{CAUSE[s.primaryCause]} · {s.farm.name}</span>
            <span className="text-[13px] text-[var(--ink-3)]">{when(s.createdAt)}</span>
          </Link>
        ))}
      </section>
    </div>
  )
}
