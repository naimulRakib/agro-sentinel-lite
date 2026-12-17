import { notFound } from 'next/navigation'
import PrintButton from '../../../components/PrintButton'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { decimalsToBigha } from '@/lib/engine/polygon'
import { plotPlan } from '@/lib/engine/plotPlan'
import { assessWater } from '@/lib/engine/waterTest'
import { plotConditions, plotFacts } from '@/lib/services/conditions'

export const metadata = { title: 'Note for the agriculture officer' }

const CAUSE: Record<string, string> = { biotic: 'Crop disease', abiotic: 'Smoke or chemical', heavy_metal: 'Heavy metal', unknown: 'Not sure' }
const WATER: Record<string, string> = { tubewell: 'Tubewell', canal: 'Canal', river: 'River', rain: 'Rain only' }
const day = (d: Date) => d.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric' })

/** One printable page the farmer can hand to the Upazila agriculture officer. Facts only, no names of chemicals. */
export default async function OfficerNote({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const farm = await db.farm.findFirst({ where: { id: (await params).id, userId: session.userId } })
  if (!farm) notFound()
  const now = new Date()
  const [scans, tests, conditions] = await Promise.all([
    db.scan.findMany({ where: { farmId: farm.id }, orderBy: { createdAt: 'desc' }, take: 8 }),
    db.labResult.findMany({ where: { farmId: farm.id }, orderBy: { takenOn: 'desc' }, take: 3 }),
    plotConditions(farm, now),
  ])
  const plan = plotPlan(await plotFacts(farm, conditions))
  const th = 'border-b border-[var(--line)] px-2 py-1 text-left font-medium'
  const td = 'border-b border-[var(--line)] px-2 py-1'

  return (
    <div className="container-x grid max-w-3xl gap-5 py-8 text-[14px]">
      <header className="grid gap-1">
        <p className="eyebrow">For the Upazila agriculture officer · কৃষি কর্মকর্তার জন্য</p>
        <h1 className="section-title">{farm.name}</h1>
        <p className="m-0">Farmer: {session.name} · Printed {day(now)} · AgroSentinel research prototype; decision support, not a laboratory result.</p>
      </header>

      <section className="grid gap-1">
        <h2 className="m-0 text-[1.05rem] font-semibold">Plot</h2>
        <p className="m-0">{farm.district} · {farm.lat.toFixed(4)}, {farm.lng.toFixed(4)} · {farm.areaDecimal} decimals (about {decimalsToBigha(farm.areaDecimal).toFixed(2)} bigha) · Water: {WATER[farm.irrigationSource] ?? farm.irrigationSource}{farm.canalContaminated ? ' (farmer reports waste in the water)' : ''} · Soil pH: {farm.soilPh ?? 'not tested'}{farm.neighbourSameProblem ? ' · Neighbours report the same problem' : ''}</p>
        <p className="m-0">Smoke exposure, past 7 days: {conditions.current ? `level ${Math.round(conditions.exposure.level * 100)} of 100 (100 means among the most exposed tenth of the Dhaka region), from ${conditions.exposure.sources.length} mapped source(s); an estimate from wind and mapped sites, not a measurement` : 'weather unavailable'}.</p>
      </section>

      <section className="grid gap-1">
        <h2 className="m-0 text-[1.05rem] font-semibold">Recent scans</h2>
        {scans.length === 0 ? <p className="m-0">None.</p> : (
          <table className="w-full border-collapse">
            <thead><tr>{['Date', 'Result', 'Spray advised against', 'Officer finding'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {scans.map((s) => (
                <tr key={s.id}>
                  <td className={td}>{day(s.createdAt)}</td>
                  <td className={td}>{CAUSE[s.primaryCause] ?? s.primaryCause}{s.secondaryCause ? `, also ${CAUSE[s.secondaryCause]?.toLowerCase() ?? s.secondaryCause}` : ''}</td>
                  <td className={td}>{s.spraySuppressed ? 'Yes' : 'No'}</td>
                  <td className={td}>{s.officerCause ? CAUSE[s.officerCause] ?? s.officerCause : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="grid gap-1">
        <h2 className="m-0 text-[1.05rem] font-semibold">Irrigation water tests (mg/L)</h2>
        {tests.length === 0 ? <p className="m-0">None entered.</p> : tests.map((t) => {
          const a = assessWater(t)
          return <p key={t.id} className="m-0">{day(t.takenOn)}{t.lab ? `, ${t.lab}` : ''}: {a.metals.map((m) => `${m.metal} ${m.value} (${m.status === 'over' ? 'above FAO limit' : m.status === 'watch' ? 'near level harmful to rice' : 'within limit'})`).join('; ')}. Entered by the farmer from the lab report.</p>
        })}
      </section>

      <section className="grid gap-1">
        <h2 className="m-0 text-[1.05rem] font-semibold">What the app suggested checking</h2>
        {plan.length === 0 ? <p className="m-0">Nothing.</p> : (
          <ol className="m-0 grid list-decimal gap-1 pl-5">{plan.map((p) => <li key={p.id}>{p.en}</li>)}</ol>
        )}
      </section>

      <section className="grid gap-1">
        <h2 className="m-0 text-[1.05rem] font-semibold">Officer&apos;s notes</h2>
        <div className="h-28 rounded border border-[var(--line-strong)]" />
      </section>

      <div className="justify-self-start print:hidden"><PrintButton label="Print or save as PDF · প্রিন্ট করুন" /></div>
    </div>
  )
}
