import Link from 'next/link'
import ConditionTiles from '../components/ConditionTiles'
import SprayLog from '../components/SprayLog'
import VoiceAsk from '../components/VoiceAsk'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { computeExposure } from '@/lib/engine/exposure'
import type { WeatherHour } from '@/lib/engine/pipeline'
import { spraySafeWindow } from '@/lib/engine/spraySafe'
import { FUSE, SPRAY, EXPOSURE } from '@/lib/engine/thresholds'
import { distanceKm } from '@/lib/engine/geo'
import { dhakaDay } from '@/lib/engine/time'
import { getWeather } from '@/lib/weather/openMeteo'

export const metadata = { title: 'Dashboard' }

const CAUSE: Record<string, string> = { biotic: 'Crop disease', abiotic: 'Smoke or chemical', heavy_metal: 'Heavy metal', unknown: 'Not sure' }
const when = (iso: string | Date) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', hour: '2-digit', minute: '2-digit' })

type Farm = Awaited<ReturnType<typeof db.farm.findMany>>[number]

async function PlotConditions({ farm }: { farm: Farm }) {
  const now = new Date()
  const [weather, factories, lastSpray, lastScan] = await Promise.all([
    getWeather(farm.lat, farm.lng),
    db.factory.findMany(),
    db.sprayEvent.findFirst({ where: { farmId: farm.id }, orderBy: { at: 'desc' } }),
    db.scan.findFirst({ where: { farmId: farm.id, createdAt: { gte: new Date(now.getTime() - SPRAY.reentryHours * 3_600_000) } }, orderBy: { createdAt: 'desc' } }),
  ])
  const current: WeatherHour | undefined = weather.hours.filter((h) => Date.parse(h.time) <= now.getTime()).at(-1)
  if (!current) return <p className="card">Weather is unavailable right now. · আবহাওয়ার তথ্য পাওয়া যাচ্ছে না</p>

  const sources = factories.map((f) => ({ ...f, activeMonths: f.activeMonths as number[] }))
  const exposure = computeExposure(farm, sources, weather.hours, now, EXPOSURE.osmSaturationDose)
  const today = dhakaDay(now)
  const suppressed = exposure.level >= FUSE.plumeSuppressLevel || (lastScan?.spraySuppressed ?? false)
  const window = spraySafeWindow(weather.hours, now, lastSpray?.at ?? null, suppressed)
  const next = window.find((h) => h.safe)

  return (
    <>
      <ConditionTiles
        temperature={Math.round(current.temperatureC)} humidity={Math.round(current.humidity)} precipitationMm={current.precipitationMm}
        windSpeedKmh={Math.round(current.speedKmh)} windFromDeg={Math.round(current.fromDeg)}
        maxTemperature={Math.round(Math.max(...weather.hours.filter((h) => dhakaDay(h.time) === today).map((h) => h.temperatureC)))}
        plumesActive={exposure.sources.length}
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
          {session.role !== 'farmer' && <Link href="/dealer" className="btn-ghost no-underline">Area dashboard</Link>}
        </div>
      </header>
      <VoiceAsk />
      {!farm ? <p className="card">Register a plot to start. · শুরু করতে একটি জমি যোগ করুন</p> : (
        <>
          <nav aria-label="Plots" className="flex flex-wrap gap-2">
            {farms.map((f) => <Link key={f.id} href={`/dashboard?farm=${f.id}`} aria-current={f.id === farm.id ? 'page' : undefined} className={`${f.id === farm.id ? 'btn-secondary' : 'btn-ghost'} no-underline`}>{f.name}</Link>)}
          </nav>
          <Link href={`/farm/${farm.id}`} className="justify-self-start text-[14px]">Edit this plot · জমির তথ্য বদলান</Link>
          <PlotConditions farm={farm} />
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
