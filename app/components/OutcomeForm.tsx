'use client'
import { useState } from 'react'
import { pick, type Lang } from '@/lib/i18n/text'

export default function OutcomeForm({ scanId, current, lang = 'en' }: { scanId: string; current: string | null; lang?: Lang }) {
  const t = pick(lang)
  const [message, setMessage] = useState<string>()

  async function save(e: React.ChangeEvent<HTMLSelectElement>) {
    const response = await fetch(`/api/scans/${scanId}/outcome`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cause: e.target.value }),
    }).catch(() => null)
    setMessage(response?.ok ? 'Saved. · রাখা হয়েছে' : 'Could not save. · আবার চেষ্টা করুন')
  }

  return (
    <div className="card grid gap-2">
      <label className="grid gap-1.5 text-[14px] font-medium">{t('What did the officer or lab find? · কৃষি কর্মকর্তা কী বললেন?', 'কৃষি কর্মকর্তা বা পরীক্ষাগার কী বললেন?')}
        <select className="form-input" defaultValue={current ?? ''} onChange={save}>
          <option value="" disabled>{t('Not checked yet · এখনো দেখানো হয়নি', 'এখনো দেখানো হয়নি')}</option>
          <option value="biotic">{t('Disease · রোগ', 'রোগ')}</option>
          <option value="abiotic">{t('Smoke or chemical · ধোঁয়া বা রাসায়নিক', 'ধোঁয়া বা রাসায়নিক')}</option>
          <option value="heavy_metal">{t('Heavy metal · ভারী ধাতু', 'ভারী ধাতু')}</option>
        </select>
      </label>
      <p role="status" className="m-0 text-[13px]">{message}</p>
    </div>
  )
}
