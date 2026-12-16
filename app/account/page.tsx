import DeleteAccountForm from '../components/DeleteAccountForm'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'

export const metadata = { title: 'My account' }

export default async function AccountPage() {
  const session = await requireSession()
  const [farms, scans] = await Promise.all([db.farm.count({ where: { userId: session.userId } }), db.scan.count({ where: { userId: session.userId } })])
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">My account · আমার অ্যাকাউন্ট</h1>
      <p className="m-0 text-[14px] text-[var(--ink-2)]">{session.name} · {session.role}. You have {farms} plot{farms === 1 ? '' : 's'} and {scans} scan{scans === 1 ? '' : 's'} saved.</p>
      <section className="card grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">Download my data · আমার তথ্য নামান</h2>
        <p className="m-0 text-[13px] text-[var(--ink-2)]">A JSON file with your plots, scans, surveys, spray records and water tests. Photos are not included; each scan&apos;s PDF report has its photo.</p>
        <a className="btn-secondary justify-self-start no-underline" href="/api/account/export" download>Download JSON</a>
      </section>
      <DeleteAccountForm />
    </div>
  )
}
