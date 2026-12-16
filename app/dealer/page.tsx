import { redirect } from 'next/navigation'
import ClusterMap from '../components/ClusterMap'
import { requireSession } from '@/lib/auth/session'
import { dealerOverview } from '@/lib/services/dealer'

export const metadata = { title: 'Area dashboard' }

const CAUSE: Record<string, string> = { biotic: 'Crop disease', abiotic: 'Smoke or chemical', heavy_metal: 'Heavy metal' }

export default async function DealerPage() {
  const session = await requireSession()
  if (session.role !== 'dealer' && session.role !== 'admin') redirect('/dashboard')
  const { points, alerts, totals, districts } = await dealerOverview()

  return (
    <div className="container-x grid gap-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Area dashboard · last 30 days</h1>
        <div className="flex flex-wrap gap-2"><a href="/data" className="btn-ghost no-underline">Partner feeds</a><a href="/api/dealer/export" className="btn-ghost no-underline">Export CSV</a></div>
      </header>
      {totals.demo > 0 && <p className="alert alert-warning m-0">{totals.demo} of {totals.scans} scans here are synthetic demo data, not real farms.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Shared scans', totals.scans], ['Spraying advised against', totals.sprayBlocked], ['Answered "not sure"', totals.undecided]].map(([label, value]) => (
          <div key={label} className="card"><p className="m-0 text-[13px] text-[var(--ink-3)]">{label}</p><p className="m-0 text-[2rem] font-bold tabular-nums">{value}</p></div>
        ))}
      </div>
      <ClusterMap points={points} />
      <p className="m-0 flex flex-wrap gap-2"><span className="cause cause-biotic">Crop disease</span><span className="cause cause-chem">Smoke or chemical</span><span className="cause cause-metal">Heavy metal</span></p>
      <section className="grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">By district</h2>
        {districts.length === 0 ? <p className="m-0 text-[14px]">No shared scans yet.</p> : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scans by district">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="text-left text-[13px] text-[var(--ink-3)]">
                  {['District', 'Scans', 'Disease', 'Smoke or chemical', 'Metal', 'Not sure', 'Spray advised against', 'This week / last week', 'Most common'].map((h) => <th key={h} className="border-b border-[var(--line)] px-2 py-1.5 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {districts.map((d) => (
                  <tr key={d.district} className="tabular-nums">
                    <td className="border-b border-[var(--line)] px-2 py-1.5 font-medium">{d.district}</td>
                    {[d.scans, d.byCause.biotic, d.byCause.abiotic, d.byCause.heavy_metal, d.byCause.unknown, d.sprayBlocked, `${d.thisWeek} / ${d.lastWeek}`].map((v, i) => <td key={i} className="border-b border-[var(--line)] px-2 py-1.5">{v}</td>)}
                    <td className="border-b border-[var(--line)] px-2 py-1.5">{d.leading ? CAUSE[d.leading] : 'No clear lead'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">Clusters this week (5 or more matching scans within 5 km)</h2>
        {alerts.length === 0 && <p className="m-0 text-[14px]">None.</p>}
        {alerts.map((a) => <p key={`${a.cause}${a.lat}${a.lng}`} className="card card-sm m-0">{CAUSE[a.cause]} · {a.district} · {a.count} scans</p>)}
      </section>
    </div>
  )
}
