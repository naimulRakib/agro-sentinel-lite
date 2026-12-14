import FarmForm from '../../components/FarmForm'
import { requireSession } from '@/lib/auth/session'

export const metadata = { title: 'Register a plot' }

export default async function FarmSetupPage() {
  await requireSession()
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">Register a plot · জমি যোগ করুন</h1>
      <FarmForm />
    </div>
  )
}
