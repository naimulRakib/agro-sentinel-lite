import { notFound } from 'next/navigation'
import DeleteButton from '../../components/DeleteButton'
import FarmEditForm from '../../components/FarmEditForm'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'

export const metadata = { title: 'Edit plot' }

export default async function EditFarmPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession()
  const farm = await db.farm.findFirst({ where: { id: (await params).id, userId: session.userId } })
  if (!farm) notFound()
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">Edit plot · জমির তথ্য</h1>
      <p className="m-0 text-[14px] text-[var(--ink-2)]">{farm.district} · {farm.lat.toFixed(4)}, {farm.lng.toFixed(4)}. To move a plot, delete it and add it again.</p>
      <FarmEditForm farm={farm} />
      <DeleteButton url={`/api/farms/${farm.id}`} label="Delete this plot" question="Delete this plot with all its scans, photos and reports? · সব স্ক্যান সহ জমিটি মুছবেন?" />
    </div>
  )
}
