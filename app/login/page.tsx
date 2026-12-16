import Link from 'next/link'
import AuthForm from '../components/AuthForm'
import AuthShell from '../components/AuthShell'
import DemoLogin from '../components/DemoLogin'
import { getLang } from '@/lib/i18n/server'
import { pick } from '@/lib/i18n/text'

export const metadata = { title: 'Log in' }

export default async function LoginPage() {
  const lang = await getLang()
  const t = pick(lang)
  return (
    <AuthShell lang={lang} title="Welcome back" titleBn="স্বাগতম ফিরে" subtitle={t('Log in to see your plots, scans and alerts.', 'আপনার জমি, স্ক্যান ও সতর্কতা দেখতে লগ ইন করুন।')}
      footer={<>{t('New here?', 'নতুন?')} <Link href="/signup" className="font-semibold text-[var(--brand)]">{t('Create an account', 'অ্যাকাউন্ট খুলুন')}</Link></>}>
      <div className="grid gap-4">
        <DemoLogin lang={lang} />
        <AuthForm mode="login" lang={lang} />
      </div>
    </AuthShell>
  )
}
