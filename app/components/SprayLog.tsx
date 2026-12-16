'use client'
import { useState } from 'react'
import { pick, type Lang } from '@/lib/i18n/text'

export default function SprayLog({ farmId, lang = 'en' }: { farmId: string; lang?: Lang }) {
  const t = pick(lang)
  const [message, setMessage] = useState<string>()
  const [shared, setShared] = useState(false)

  async function record() {
    if (!window.confirm(t('Record that this plot was sprayed just now? · এইমাত্র স্প্রে করা হয়েছে?', 'এই জমিতে এইমাত্র স্প্রে করা হয়েছে বলে লিখে রাখবেন?'))) return
    const response = await fetch('/api/sprays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmId, shared }),
    }).catch(() => null)
    if (response?.ok) return window.location.reload() // the spray window changes
    setMessage(t('Could not save. · আবার চেষ্টা করুন', 'রাখা যায়নি। আবার চেষ্টা করুন'))
  }

  return (
    <div className="grid justify-items-start gap-1">
      <label className="flex gap-2 text-[14px]"><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> {t('Warn neighbouring plots (your name and place are not shown)', 'পাশের জমির কৃষকদের সতর্ক করুন (আপনার নাম ও জায়গা দেখানো হবে না)')}</label>
      <button type="button" className="btn-ghost" onClick={record}>{t('I sprayed just now · স্প্রে করেছি', 'এইমাত্র স্প্রে করেছি')}</button>
      {message && <p role="status" className="m-0 text-[13px]">{message}</p>}
    </div>
  )
}
