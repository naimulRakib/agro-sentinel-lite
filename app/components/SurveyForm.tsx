'use client'
import { useState } from 'react'
import { pick, type Lang } from '@/lib/i18n/text'

const CHECKS = [
  ['smokeSeen', 'Did you see smoke over the field this week?', 'এই সপ্তাহে জমিতে ধোঁয়া দেখেছেন?'],
  ['smokeNear', 'Is the smoke source closer than 500 m?', 'ধোঁয়ার উৎস কি ৫০০ মিটারের কাছে?'],
  ['waterColorChange', 'Has the irrigation water changed colour?', 'সেচের পানির রং বদলেছে?'],
  ['waterOdour', 'Does the water smell of chemicals or sewage?', 'পানিতে রাসায়নিক বা নর্দমার গন্ধ আছে?'],
  ['fishKill', 'Have fish died in water nearby?', 'আশপাশের পানিতে মাছ মরেছে?'],
  ['neighbourSame', 'Do neighbouring fields show the same damage?', 'পাশের জমিতেও কি একই সমস্যা?'],
  ['neighbourSprayed', 'Did a neighbour spray nearby in the last few hours?', 'পাশের জমিতে কি কিছুক্ষণ আগে স্প্রে হয়েছে?'],
] as const

const SELECTS = [
  ['smokeFrequency', 'How often did you see smoke?', 'কতবার ধোঁয়া দেখেছেন?', [['once', 'Once · একবার'], ['several', 'Several days · কয়েকদিন'], ['daily', 'Every day · প্রতিদিন']]],
  ['arsenicTest', 'Has the tubewell water been tested for arsenic?', 'নলকূপের পানি কি আর্সেনিক পরীক্ষা করা হয়েছে?', [['not_tested', 'Not tested · করা হয়নি'], ['safe', 'Safe · নিরাপদ'], ['unsafe', 'Unsafe · অনিরাপদ']]],
  ['yellowing', 'Where are the leaves turning yellow?', 'পাতা কোথায় হলুদ হচ্ছে?', [['none', 'Nowhere · কোথাও না'], ['tips', 'At the tips · আগায়'], ['between_veins', 'Between the veins · শিরার মাঝে']]],
] as const

export default function SurveyForm({ farms, lang = 'en' }: { farms: { id: string; name: string }[]; lang?: Lang }) {
  const t = pick(lang)
  /** Option labels are written "English · বাংলা". */
  const option = (label: string) => (lang === 'bn' ? label.split(' · ')[1] : label)
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const response = await fetch('/api/surveys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null)
    setMessage(response?.ok ? t('Saved for this week. · এই সপ্তাহের উত্তর রাখা হয়েছে', 'এই সপ্তাহের উত্তর রাখা হয়েছে') : t('Could not save. Try again. · আবার চেষ্টা করুন', 'রাখা যায়নি। আবার চেষ্টা করুন'))
  }

  return (
    <form method="post" onSubmit={submit} onChange={() => setMessage(undefined)} className="card grid gap-4">
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Plot · জমি', 'জমি')}
        <select className="form-input" name="farmId">{farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      </label>
      {CHECKS.map(([name, en, bn]) => (
        <label key={name} className="flex gap-3 text-[15px]"><input type="checkbox" name={name} /> <span>{lang === 'en' && <>{en}<br /></>}<span lang="bn">{bn}</span></span></label>
      ))}
      {SELECTS.map(([name, en, bn, options]) => (
        <label key={name} className="grid gap-1.5 text-[14px] font-medium">{lang === 'en' && en}<span lang="bn" className="font-normal">{bn}</span>
          <select className="form-input" name={name} defaultValue="">
            <option value="">{option('No answer · উত্তর নেই')}</option>
            {options.map(([v, l]) => <option key={v} value={v}>{option(l)}</option>)}
          </select>
        </label>
      ))}
      <button className="btn-primary" style={{ minHeight: 48 }}>{t('Save answers', 'উত্তর রাখুন')}</button>
      <p role="status" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
