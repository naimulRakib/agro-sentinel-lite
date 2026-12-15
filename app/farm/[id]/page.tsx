import { notFound } from 'next/navigation'
import DeleteButton from '../../components/DeleteButton'
import FarmEditForm from '../../components/FarmEditForm'
import LabResultForm from '../../components/LabResultForm'
import { assessWater } from '@/lib/engine/waterTest'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'

export const metadata = { title: 'Edit plot' }

export default async function EditFarmPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const farm = await db.farm.findFirst({ where: { id: (await params).id, userId: session.userId } })
  if (!farm) notFound()
  const results = await db.labResult.findMany({ where: { farmId: farm.id }, orderBy: { takenOn: 'desc' }, take: 5 })
  const STATUS = { ok: 'within the FAO limit', watch: 'arsenic near the level that can harm rice', over: 'above the FAO limit' }
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">Edit plot · জমির তথ্য</h1>
      <p className="m-0 text-[14px] text-[var(--ink-2)]">{farm.district} · {farm.lat.toFixed(4)}, {farm.lng.toFixed(4)}. To move a plot, delete it and add it again.</p>
      <FarmEditForm farm={farm} />
      <LabResultForm farmId={farm.id} />
      {results.length > 0 && (
        <section className="grid gap-2">
          <h2 className="m-0 text-[1.1rem] font-semibold">Saved water tests</h2>
          {results.map((r) => {
            const a = assessWater(r)
            return (
              <div key={r.id} className="card card-sm flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <span>{r.takenOn.toISOString().slice(0, 10)}{r.lab ? ` · ${r.lab}` : ''}: {a.metals.map((m) => `${m.metal} ${m.value}`).join(', ')} mg/L. {a.overall ? STATUS[a.overall] : ''}</span>
                <DeleteButton url={`/api/lab-results/${r.id}`} label="Delete" question="Delete this result? · ফলটি মুছবেন?" />
              </div>
            )
          })}
          <p className="m-0 text-[12px] text-[var(--ink-3)]">Compared with FAO&apos;s long-term limits for irrigation water (arsenic 0.10, cadmium 0.01, chromium 0.10, lead 5 mg/L). Soil and grain are not compared: we have no verified limit for them.</p>
        </section>
      )}
      <DeleteButton url={`/api/farms/${farm.id}`} label="Delete this plot" question="Delete this plot with all its scans, photos and reports? · সব স্ক্যান সহ জমিটি মুছবেন?" />
    </div>
  )
}
