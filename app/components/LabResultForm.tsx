'use client'
import { useState } from 'react'
import { pick, type Lang } from '@/lib/i18n/text'

const FIELDS = [['arsenic', 'Arsenic · আর্সেনিক'], ['cadmium', 'Cadmium · ক্যাডমিয়াম'], ['chromium', 'Chromium · ক্রোমিয়াম'], ['lead', 'Lead · সীসা']] as const

/** The farmer types what the laboratory report says, in mg/L. Leave a metal blank if it was not measured. */
export default function LabResultForm({ farmId, lang = 'en' }: { farmId: string; lang?: Lang }) {
  const t = pick(lang)
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const response = await fetch('/api/lab-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmId, ...Object.fromEntries(new FormData(e.currentTarget)) }),
    }).catch(() => null)
    if (response?.ok) return window.location.reload()
    setMessage(t('Could not save. Enter the date and at least one value. · তারিখ ও অন্তত একটি মান দিন', 'রাখা যায়নি। তারিখ ও অন্তত একটি মান দিন'))
  }

  const label = 'grid gap-1.5 text-[14px] font-medium'
  return (
    <form onSubmit={submit} className="card grid gap-3">
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('Water test result · পানি পরীক্ষার ফল', 'পানি পরীক্ষার ফল')}</h2>
      <p className="m-0 text-[13px] text-[var(--ink-2)]">{t('Irrigation water only, in mg/L, as printed on the laboratory report. Leave a metal blank if it was not measured.', 'শুধু সেচের পানি, mg/L-এ, পরীক্ষাগারের কাগজে যেমন লেখা আছে। যে ধাতু মাপা হয়নি সেটি ফাঁকা রাখুন।')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([name, text]) => <label key={name} className={label}>{lang === 'bn' ? text.split(' · ')[1] : text}<input className="form-input" name={name} type="number" min={0} max={1000} step="any" inputMode="decimal" /></label>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>{t('Date tested · তারিখ', 'পরীক্ষার তারিখ')} <input className="form-input" name="takenOn" type="date" required max={new Date().toISOString().slice(0, 10)} /></label>
        <label className={label}>{t('Laboratory, optional · ল্যাব', 'পরীক্ষাগার (ইচ্ছামতো)')} <input className="form-input" name="lab" maxLength={80} /></label>
      </div>
      <button className="btn-primary" style={{ minHeight: 48 }}>{t('Save result', 'ফল রাখুন')}</button>
      <p role="status" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
