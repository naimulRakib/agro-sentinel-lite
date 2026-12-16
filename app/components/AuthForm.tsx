'use client'
import { useState } from 'react'
import { Field, FormError } from './AuthShell'

const ERRORS: Record<string, string> = {
  credentials: 'Wrong email or password. · ইমেইল বা পাসওয়ার্ড ভুল হয়েছে',
  exists: 'This email already has an account. · এই ইমেইলে আগেই একাউন্ট আছে',
  invalid: 'Check the form: a valid email and at least 8 characters. · তথ্যগুলো আবার দেখুন',
  rate: 'Too many attempts. Wait a few minutes. · কিছুক্ষণ পরে চেষ্টা করুন',
  network: 'Could not reach the server. Try again. · আবার চেষ্টা করুন',
}

export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const signup = mode === 'signup'

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError(undefined)
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      })
      if (response.ok) {
        const { role } = await response.json()
        return window.location.assign(role === 'farmer' ? '/dashboard' : role === 'officer' ? '/officer' : '/dealer') // full load, so the header updates
      }
      const body = await response.json().catch(() => ({}))
      setError(ERRORS[body.error] ?? ERRORS.network)
    } catch {
      setError(ERRORS.network)
    }
    setBusy(false)
  }

  return (
    <>
      <FormError message={error} />
      {/* method="post" keeps the password out of the URL if JavaScript has not loaded yet */}
      <form method="post" className="grid gap-4" onSubmit={submit}>
        {signup && <Field label="Name" labelBn="নাম" name="name" type="text" autoComplete="name" />}
        <Field label="Email" labelBn="ইমেইল" name="email" type="email" autoComplete="email" />
        <Field label="Password" labelBn="পাসওয়ার্ড" name="password" type="password"
          autoComplete={signup ? 'new-password' : 'current-password'} hint={signup ? 'At least 8 characters.' : undefined} />
        <button type="submit" disabled={busy} className="btn-primary mt-1 w-full" style={{ minHeight: 48, fontSize: 15 }}>
          {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
        </button>
      </form>
    </>
  )
}
