import { redirect } from 'next/navigation'
import SurveyForm from '../components/SurveyForm'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getLang } from '@/lib/i18n/server'
import { pick } from '@/lib/i18n/text'

export const metadata = { title: 'Weekly survey' }

export default async function SurveyPage() {
  const session = await requireSession()
  const lang = await getLang()
  const t = pick(lang)
  const farms = await db.farm.findMany({ where: { userId: session.userId }, select: { id: true, name: true } })
  if (!farms.length) redirect('/farm/setup')
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">{t('Weekly survey · সাপ্তাহিক প্রশ্ন', 'সাপ্তাহিক প্রশ্ন')}</h1>
      <SurveyForm farms={farms} lang={lang} />
    </div>
  )
}
