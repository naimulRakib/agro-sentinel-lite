import { redirect } from 'next/navigation'
import { ActiveToggle, NewStaffForm } from '../../components/TeamForms'
import { requireSession } from '@/lib/auth/session'
import { listStaff } from '@/lib/services/team'

export const metadata = { title: 'Team' }

export default async function TeamPage() {
  const session = await requireSession()
  if (session.role !== 'admin') redirect('/dashboard')
  const staff = await listStaff()

  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <header className="grid gap-1">
        <h1 className="section-title">Team</h1>
        <p className="m-0 text-[14px]">Field workers send field reports and label shared scans blind. Officers also approve reports and confirm scans. A switched-off account cannot sign in, and anyone still signed in is signed out at once. Its reports and labels are kept.</p>
        <p className="m-0 text-[14px]"><a href="/dealer">Area dashboard</a> · <a href="/officer">Scans to label</a> · <a href="/field">Field reports</a> · <a href="/data">Data for partners</a></p>
      </header>
      <NewStaffForm />
      <section className="card overflow-x-auto" tabIndex={0} aria-labelledby="staff-list">
        <h2 id="staff-list" className="m-0 mb-2 text-[1.1rem] font-semibold">Accounts ({staff.length})</h2>
        <table className="w-full text-left text-[14px]">
          <thead><tr>{['Name', 'Role', 'District', 'Status', ''].map((h, i) => <th key={i} scope="col" className="p-1">{h || <span className="visually-hidden">Action</span>}</th>)}</tr></thead>
          <tbody>{staff.map((u) => (
            <tr key={u.id} className={u.disabledAt ? 'text-[var(--ink-3)]' : undefined}>
              <td className="p-1">{u.name}<br /><span className="text-[12px]">{u.email}</span></td>
              <td className="p-1">{u.role === 'field' ? 'Field worker' : 'Officer'}</td>
              <td className="p-1">{u.district ?? '—'}</td>
              <td className="p-1">{u.disabledAt ? `Off since ${u.disabledAt.toISOString().slice(0, 10)}` : 'Active'}</td>
              <td className="p-1"><ActiveToggle id={u.id} active={!u.disabledAt} name={u.name} /></td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  )
}
