'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import AuthShell, { FormError } from '../components/AuthShell'
import DemoLogin from '../components/DemoLogin'

// Front-end only: credentials are checked in the browser against the demo account.
const DEMO = { email: 'farmer1@gmail.com', password: '12345678' }

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string>()
  return (
    <AuthShell title="Welcome back" titleBn="স্বাগতম ফিরে" subtitle="Log in to see your plots, scans and alerts." footer={<>Front-end preview: only the demo account works.</>}>
      <DemoLogin />
      <FormError message={error} />
      <form className="grid gap-4" onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        if (f.get('email') === DEMO.email && f.get('password') === DEMO.password) router.push('/dashboard')
        else setError('Wrong email or password. · ইমেইল বা পাসওয়ার্ড ভুল হয়েছে')
      }}>
        <label className="grid gap-1.5 text-[14px] font-medium">Email <input className="form-input" name="email" type="email" required autoComplete="email" /></label>
        <label className="grid gap-1.5 text-[14px] font-medium">Password <input className="form-input" name="password" type="password" required autoComplete="current-password" /></label>
        <button type="submit" className="btn-primary mt-1 w-full" style={{ minHeight: 48, fontSize: 15 }}>Log in</button>
      </form>
    </AuthShell>
  )
}
