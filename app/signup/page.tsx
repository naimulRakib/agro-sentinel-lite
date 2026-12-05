import Link from 'next/link'
import AuthShell from '../components/AuthShell'
import DemoLogin from '../components/DemoLogin'

export const metadata = { title: 'Create an account' }

export default function SignUpPage() {
  return (
    <AuthShell title="Create your account" titleBn="নতুন একাউন্ট"
      subtitle="Sign-up needs the full app with its database. In this front-end preview, use the demo account."
      footer={<Link href="/login" className="font-semibold text-[var(--brand)]">Go to log in</Link>}>
      <DemoLogin />
    </AuthShell>
  )
}
