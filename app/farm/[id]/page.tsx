import { notFound } from 'next/navigation'
import DeleteButton from '../../components/DeleteButton'
import FarmEditForm from '../../components/FarmEditForm'
import LabResultForm from '../../components/LabResultForm'
import { districtBn } from '@/lib/engine/complaint'
import { assessWater } from '@/lib/engine/waterTest'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getLang } from '@/lib/i18n/server'
import { pick } from '@/lib/i18n/text'

export const metadata = { title: 'Edit plot' }

export default async function EditFarmPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const lang = await getLang()
  const t = pick(lang)
  const farm = await db.farm.findFirst({ where: { id: (await params).id, userId: session.userId } })
  if (!farm) notFound()
  const results = await db.labResult.findMany({ where: { farmId: farm.id }, orderBy: { takenOn: 'desc' }, take: 5 })
  const STATUS = t({ ok: 'within the FAO limit', watch: 'arsenic near the level that can harm rice', over: 'above the FAO limit' }, { ok: 'FAO-র সীমার ভেতরে', watch: 'আর্সেনিক ধানের ক্ষতির মাত্রার কাছাকাছি', over: 'FAO-র সীমার উপরে' })
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">{t('Edit plot · জমির তথ্য', 'জমির তথ্য')}</h1>
      <p className="m-0 text-[14px] text-[var(--ink-2)]">{t(farm.district, districtBn(farm.district))} · {farm.lat.toFixed(4)}, {farm.lng.toFixed(4)}. {t('To move a plot, delete it and add it again.', 'জমির অবস্থান বদলাতে হলে মুছে আবার যোগ করুন।')}</p>
      <FarmEditForm farm={farm} lang={lang} />
      <LabResultForm farmId={farm.id} lang={lang} />
      {results.length > 0 && (
        <section className="grid gap-2">
          <h2 className="m-0 text-[1.1rem] font-semibold">{t('Saved water tests', 'রাখা পানি পরীক্ষা')}</h2>
          {results.map((r) => {
            const a = assessWater(r)
            return (
              <div key={r.id} className="card card-sm flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <span>{r.takenOn.toISOString().slice(0, 10)}{r.lab ? ` · ${r.lab}` : ''}: {a.metals.map((m) => `${m.metal} ${m.value}`).join(', ')} mg/L. {a.overall ? STATUS[a.overall] : ''}</span>
                <DeleteButton url={`/api/lab-results/${r.id}`} label={t('Delete', 'মুছুন')} question={t('Delete this result? · ফলটি মুছবেন?', 'ফলটি মুছবেন?')} />
              </div>
            )
          })}
          <p className="m-0 text-[12px] text-[var(--ink-3)]">{t("Compared with FAO's long-term limits for irrigation water (arsenic 0.10, cadmium 0.01, chromium 0.10, lead 5 mg/L). Soil and grain are not compared: we have no verified limit for them.", 'সেচের পানির জন্য FAO-র দীর্ঘমেয়াদি সীমার সাথে তুলনা (আর্সেনিক ০.১০, ক্যাডমিয়াম ০.০১, ক্রোমিয়াম ০.১০, সীসা ৫ mg/L)। মাটি ও চালের তুলনা করা হয় না: সেগুলোর যাচাই করা কোনো সীমা আমাদের কাছে নেই।')}</p>
        </section>
      )}
      <DeleteButton url={`/api/farms/${farm.id}`} label={t('Delete this plot', 'জমিটি মুছুন')} question={t('Delete this plot with all its scans, photos and reports? · সব স্ক্যান সহ জমিটি মুছবেন?', 'সব স্ক্যান, ছবি ও প্রতিবেদনসহ জমিটি মুছবেন?')} />
    </div>
  )
}
