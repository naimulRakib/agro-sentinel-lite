import { redirect } from 'next/navigation'
import ScanForm from '../components/ScanForm'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'

export const metadata = { title: 'New scan' }

export default async function ScanPage() {
  const session = await requireSession()
  const farms = await db.farm.findMany({ where: { userId: session.userId }, select: { id: true, name: true } })
  if (!farms.length) redirect('/farm/setup')
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">New scan · পাতা পরীক্ষা</h1>
      <p className="text-[var(--ink-2)]">One leaf, close up, in daylight. · দিনের আলোতে একটি পাতার কাছ থেকে ছবি তুলুন।</p>
      <ScanForm farms={farms} />
    </div>
  )
}
