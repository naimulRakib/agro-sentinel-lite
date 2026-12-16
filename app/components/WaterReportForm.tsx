'use client'
import { useState } from 'react'
import { pick, type Lang } from '@/lib/i18n/text'

export default function WaterReportForm({ farmId, lang = 'en' }: { farmId: string; lang?: Lang }) {
  const t = pick(lang)
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const signs = { colour: data.has('colour'), odour: data.has('odour'), fishKill: data.has('fishKill') }
    if (!Object.values(signs).some(Boolean)) return setMessage(t('Tick what you saw first.', 'আগে কী দেখেছেন তাতে টিক দিন।'))
    const response = await fetch('/api/water-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmId, source: data.get('source'), ...signs }),
    }).catch(() => null)
    if (response?.ok) form.reset()
    setMessage(response?.ok ? t('Sent. Nearby farmers will see it without your name.', 'পাঠানো হয়েছে। আশপাশের কৃষকরা আপনার নাম ছাড়া দেখবেন।') : t('Could not send. Try again.', 'পাঠানো যায়নি। আবার চেষ্টা করুন।'))
  }

  return (
    <details>
      <summary className="cursor-pointer text-[14px] font-medium">{t('Report polluted water nearby', 'আশপাশের দূষিত পানির কথা জানান')}</summary>
      <form method="post" onSubmit={submit} onChange={() => setMessage(undefined)} className="mt-3 grid gap-3">
        <label className="grid gap-1.5 text-[14px] font-medium">{t('Where is the water?', 'পানিটা কোথায়?')}
          <select className="form-input" name="source">
            <option value="canal">{t('Canal', 'খাল')}</option>
            <option value="river">{t('River', 'নদী')}</option>
            <option value="pond">{t('Pond', 'পুকুর')}</option>
            <option value="other">{t('Other', 'অন্যান্য')}</option>
          </select>
        </label>
        {([
          ['colour', t('Its colour has changed', 'রং বদলেছে')],
          ['odour', t('It smells of chemicals or sewage', 'রাসায়নিক বা নর্দমার গন্ধ আছে')],
          ['fishKill', t('Fish have died', 'মাছ মরেছে')],
        ] as const).map(([name, label]) => (
          <label key={name} className="flex gap-2 text-[14px]"><input type="checkbox" name={name} /> {label}</label>
        ))}
        <button className="btn-secondary justify-self-start">{t('Send report', 'রিপোর্ট পাঠান')}</button>
        <p role="status" className="m-0 text-[13px]">{message}</p>
      </form>
    </details>
  )
}
