import Link from 'next/link'
import AuthForm from '../components/AuthForm'
import AuthShell from '../components/AuthShell'
import { getLang } from '@/lib/i18n/server'
import { pick } from '@/lib/i18n/text'

export const metadata = { title: 'Create an account' }

export default async function SignUpPage() {
  const lang = await getLang()
  const t = pick(lang)
  return (
    <AuthShell lang={lang} title="Create your account" titleBn="নতুন একাউন্ট" subtitle={t('Register to save your plots and scans.', 'আপনার জমি ও স্ক্যান রাখতে নিবন্ধন করুন।')}
      footer={<>{t('Already registered?', 'আগে নিবন্ধন করেছেন?')} <Link href="/login" className="font-semibold text-[var(--brand)]">{t('Log in', 'লগ ইন')}</Link></>}>
      <AuthForm mode="signup" lang={lang} />
    </AuthShell>
  )
}
