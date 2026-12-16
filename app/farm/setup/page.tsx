import FarmForm from '../../components/FarmForm'
import { requireSession } from '@/lib/auth/session'
import { getLang } from '@/lib/i18n/server'
import { pick } from '@/lib/i18n/text'

export const metadata = { title: 'Register a plot' }

export default async function FarmSetupPage() {
  await requireSession()
  const lang = await getLang()
  const t = pick(lang)
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">{t('Register a plot · জমি যোগ করুন', 'জমি যোগ করুন')}</h1>
      <FarmForm lang={lang} />
    </div>
  )
}
