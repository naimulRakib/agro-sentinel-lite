'use client'
import { useState } from 'react'
import { WATER } from '@/lib/services/farmSchema'
import { pick, type Lang } from '@/lib/i18n/text'

const WATER_BN: Record<string, string> = { tubewell: 'টিউবওয়েল', canal: 'খাল', river: 'নদী', rain: 'বৃষ্টি' }

interface Plot {
  id: string
  name: string
  irrigationSource: string
  canalContaminated: boolean
  neighbourSameProblem: boolean
  soilPh: number | null
  pricePerMaund: number | null
  expectedMaund: number | null
  sprayCostBdt: number | null
}

export default function FarmEditForm({ farm, lang = 'en' }: { farm: Plot; lang?: Lang }) {
  const t = pick(lang)
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const response = await fetch(`/api/farms/${farm.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null)
    setMessage(response?.ok ? t('Saved. · রাখা হয়েছে', 'রাখা হয়েছে') : t('Could not save. · আবার চেষ্টা করুন', 'রাখা যায়নি। আবার চেষ্টা করুন'))
  }

  const label = 'grid gap-1.5 text-[14px] font-medium'
  return (
    <form method="post" onSubmit={submit} onChange={() => setMessage(undefined)} className="card grid gap-4">
      <label className={label}>{t('Plot name · জমির নাম', 'জমির নাম')} <input className="form-input" name="name" defaultValue={farm.name} required minLength={2} maxLength={60} /></label>
      <label className={label}>{t('Irrigation water · সেচের পানি', 'সেচের পানি')}
        <select className="form-input" name="irrigationSource" defaultValue={farm.irrigationSource}>{WATER.map((w) => <option key={w} value={w}>{t<string>(w, WATER_BN[w])}</option>)}</select>
      </label>
      <label className={label}>{t('Soil pH, if tested · মাটির pH', 'মাটির pH (পরীক্ষা করা থাকলে)')} <input className="form-input" name="soilPh" type="number" min={3} max={10} step="0.1" defaultValue={farm.soilPh ?? ''} /></label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="canalContaminated" defaultChecked={farm.canalContaminated} /> {t('Factory waste reaches our water · পানিতে কারখানার বর্জ্য আসে', 'পানিতে কারখানার বর্জ্য আসে')}</label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="neighbourSameProblem" defaultChecked={farm.neighbourSameProblem} /> {t('Neighbours have the same damage · পাশের জমিতেও একই সমস্যা', 'পাশের জমিতেও একই সমস্যা')}</label>
      <fieldset className="grid gap-3 border-0 p-0">
        <legend className="text-[14px] font-semibold">{t('Money at stake, optional · টাকার হিসাব (ইচ্ছামতো)', 'টাকার হিসাব (ইচ্ছামতো)')}</legend>
        <label className={label}>{t('Price per maund, BDT · প্রতি মণের দাম', 'প্রতি মণের দাম (টাকা)')} <input className="form-input" name="pricePerMaund" type="number" min={1} step="1" defaultValue={farm.pricePerMaund ?? ''} /></label>
        <label className={label}>{t('Expected yield from this plot, maunds · আনুমানিক ফলন (মণ)', 'আনুমানিক ফলন (মণ)')} <input className="form-input" name="expectedMaund" type="number" min={1} step="1" defaultValue={farm.expectedMaund ?? ''} /></label>
        <label className={label}>{t('Cost of one spray on this plot, BDT · একবার স্প্রের খরচ', 'একবার স্প্রের খরচ (টাকা)')} <input className="form-input" name="sprayCostBdt" type="number" min={1} step="1" defaultValue={farm.sprayCostBdt ?? ''} /></label>
      </fieldset>
      <button className="btn-primary" style={{ minHeight: 48 }}>{t('Save changes', 'পরিবর্তন রাখুন')}</button>
      <p role="status" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
