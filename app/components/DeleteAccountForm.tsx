'use client'
import { useState } from 'react'

/** Asks for the password, then removes the account and everything under it. */
export default function DeleteAccountForm() {
  const [message, setMessage] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const password = new FormData(e.currentTarget).get('password')
    if (!window.confirm('Delete your account with all plots, scans and reports? This cannot be undone. · সব তথ্যসহ অ্যাকাউন্ট মুছবেন? আর ফেরানো যাবে না')) return
    setBusy(true)
    const response = await fetch('/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }).catch(() => null)
    if (response?.ok) return window.location.assign('/')
    setBusy(false)
    setMessage(response?.status === 401 ? 'Wrong password. · পাসওয়ার্ড ভুল' : response?.status === 429 ? 'Too many tries. Wait a few minutes. · কিছুক্ষণ পরে চেষ্টা করুন' : 'Could not delete. · মুছতে পারা যায়নি')
  }

  return (
    <form onSubmit={submit} className="card grid gap-3">
      <h2 className="m-0 text-[1.1rem] font-semibold">Delete my account · অ্যাকাউন্ট মুছুন</h2>
      <p className="m-0 text-[13px] text-[var(--ink-2)]">Removes your plots, scans, photos, reports and water tests for good. Type your password to confirm.</p>
      <label className="grid gap-1.5 text-[14px] font-medium">Password · পাসওয়ার্ড
        <input className="form-input" name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </label>
      <button className="btn-ghost justify-self-start" style={{ color: 'var(--danger)' }} disabled={busy}>Delete everything</button>
      <p role="alert" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
