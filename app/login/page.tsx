import Link from 'next/link'
import AuthForm from '../components/AuthForm'
import AuthShell from '../components/AuthShell'
import DemoLogin from '../components/DemoLogin'

export const metadata = { title: 'Log in' }

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" titleBn="স্বাগতম ফিরে" subtitle="Log in to see your plots, scans and alerts."
      footer={<>New here? <Link href="/signup" className="font-semibold text-[var(--brand)]">Create an account</Link></>}>
      <div className="grid gap-4">
        <DemoLogin />
        <AuthForm mode="login" />
      </div>
    </AuthShell>
  )
}
