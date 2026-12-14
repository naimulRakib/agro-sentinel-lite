import Link from 'next/link'
import AuthForm from '../components/AuthForm'
import AuthShell from '../components/AuthShell'

export const metadata = { title: 'Create an account' }

export default function SignUpPage() {
  return (
    <AuthShell title="Create your account" titleBn="নতুন একাউন্ট" subtitle="Register to save your plots and scans."
      footer={<>Already registered? <Link href="/login" className="font-semibold text-[var(--brand)]">Log in</Link></>}>
      <AuthForm mode="signup" />
    </AuthShell>
  )
}
