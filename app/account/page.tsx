import DeleteAccountForm from '../components/DeleteAccountForm'
import { requireSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { getLang } from '@/lib/i18n/server'
import { num, pick } from '@/lib/i18n/text'

export const metadata = { title: 'My account' }

export default async function AccountPage() {
  const session = await requireSession()
  const lang = await getLang()
  const t = pick(lang)
  const [farms, scans] = await Promise.all([db.farm.count({ where: { userId: session.userId } }), db.scan.count({ where: { userId: session.userId } })])
  return (
    <div className="container-x grid max-w-xl gap-5 py-8">
      <h1 className="section-title">{t('My account · আমার অ্যাকাউন্ট', 'আমার অ্যাকাউন্ট')}</h1>
      <p className="m-0 text-[14px] text-[var(--ink-2)]">{session.name} · {t<string>(session.role, ({ farmer: 'কৃষক', dealer: 'ডিলার', officer: 'কৃষি কর্মকর্তা', admin: 'অ্যাডমিন' } as Record<string, string>)[session.role] ?? session.role)}{t('.', '।')} {t(`You have ${farms} plot${farms === 1 ? '' : 's'} and ${scans} scan${scans === 1 ? '' : 's'} saved.`, `আপনার ${num(lang, farms)}টি জমি ও ${num(lang, scans)}টি স্ক্যান রাখা আছে।`)}</p>
      <section className="card grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Download my data · আমার তথ্য নামান', 'আমার তথ্য নামান')}</h2>
        <p className="m-0 text-[13px] text-[var(--ink-2)]">{t("A JSON file with your plots, scans, surveys, spray records and water tests. Photos are not included; each scan's PDF report has its photo.", 'আপনার জমি, স্ক্যান, জরিপ, স্প্রের হিসাব ও পানি পরীক্ষাসহ একটি JSON ফাইল। ছবি এতে নেই; প্রতিটি স্ক্যানের PDF প্রতিবেদনে তার ছবি আছে।')}</p>
        <a className="btn-secondary justify-self-start no-underline" href="/api/account/export" download>{t('Download JSON', 'JSON নামান')}</a>
      </section>
      <DeleteAccountForm lang={lang} />
    </div>
  )
}
