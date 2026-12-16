import { pick, type Lang } from '@/lib/i18n/text'

/** Demo credentials shown on the auth pages so examiners can sign in. */
export default function DemoLogin({ lang = 'en' }: { lang?: Lang }) {
  const t = pick(lang)
  return (
    <div className="rounded-lg border border-[#ecc98a] bg-[var(--warn-soft)] p-3.5 text-[14px] text-[#5c3300]">
      <p className="m-0 font-semibold">{t('Examiner login · পরীক্ষকদের জন্য', 'পরীক্ষকদের জন্য লগ ইন')}</p>
      <p className="m-0 mt-1">{t('To log in now, use:', 'এখনই ঢুকতে ব্যবহার করুন:')}</p>
      <dl className="m-0 mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        <dt>{t('Email', 'ইমেইল')}</dt><dd className="m-0 mono select-all font-semibold">farmer1@gmail.com</dd>
        <dt>{t('Dealer view', 'ডিলার')}</dt><dd className="m-0 mono select-all font-semibold">dealer1@gmail.com</dd>
        <dt>{t('Officer view', 'কৃষি কর্মকর্তা')}</dt><dd className="m-0 mono select-all font-semibold">officer1@gmail.com</dd>
        <dt>{t('Field worker', 'মাঠকর্মী')}</dt><dd className="m-0 mono select-all font-semibold">field1@gmail.com</dd>
        <dt>{t('Password', 'পাসওয়ার্ড')}</dt><dd className="m-0 mono select-all font-semibold">12345678</dd>
      </dl>
    </div>
  )
}
