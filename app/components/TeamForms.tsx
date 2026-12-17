'use client'
import { useState } from 'react'

const DISTRICTS = ['Dhaka', 'Gazipur', 'Narayanganj', 'Other']
const ERRORS: Record<string, string> = { exists: 'That email already has an account.', invalid: 'Check the form: a valid email, a name and a password of at least 8 characters.' }

export function NewStaffForm() {
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  async function submit(form: HTMLFormElement) {
    setBusy(true); setError(undefined)
    const body = Object.fromEntries(new FormData(form))
    const response = await fetch('/api/admin/team', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    setBusy(false)
    if (!response?.ok) return setError(ERRORS[(await response?.json().catch(() => ({})))?.error] ?? 'Could not save. Try again.')
    window.location.reload()
  }
  return (
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(e.currentTarget) }} aria-labelledby="new-staff">
      <h2 id="new-staff" className="m-0 text-[1.1rem] font-semibold sm:col-span-2">Add a field worker or officer</h2>
      <label className="grid gap-1 text-[13px] font-medium">Name<input name="name" required minLength={2} className="form-input" autoComplete="off" /></label>
      <label className="grid gap-1 text-[13px] font-medium">Email<input name="email" type="email" required className="form-input" autoComplete="off" /></label>
      <label className="grid gap-1 text-[13px] font-medium">Role
        <select name="role" className="form-input" defaultValue="field"><option value="field">Field worker</option><option value="officer">Agriculture officer</option></select>
      </label>
      <label className="grid gap-1 text-[13px] font-medium">District
        <select name="district" className="form-input" defaultValue="Gazipur">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
      </label>
      <label className="grid gap-1 text-[13px] font-medium sm:col-span-2">First password (give it to them in person; at least 8 characters)<input name="password" type="password" required minLength={8} className="form-input" autoComplete="new-password" /></label>
      {error && <p role="alert" className="alert alert-warning m-0 sm:col-span-2">{error}</p>}
      <button type="submit" className="btn-primary justify-self-start" disabled={busy}>{busy ? 'Saving…' : 'Create account'}</button>
    </form>
  )
}

export function ActiveToggle({ id, active, name }: { id: string; active: boolean; name: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function toggle() {
    setBusy(true); setError(false)
    const response = await fetch(`/api/admin/team/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !active }) }).catch(() => null)
    if (!response?.ok) { setBusy(false); return setError(true) }
    window.location.reload()
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" className="btn-ghost" onClick={toggle} disabled={busy} aria-label={`${active ? 'Switch off' : 'Switch on'} ${name}`}>{active ? 'Switch off' : 'Switch on'}</button>
      {error && <span role="alert" className="text-[13px]">Could not save.</span>}
    </span>
  )
}
