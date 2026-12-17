'use client'
import { useState } from 'react'
import PlotPicker from './PlotPicker'
import { areaDecimals, centre, decimalsToBigha, type Point } from '@/lib/engine/polygon'
import { districtBn } from '@/lib/engine/complaint'
import { DISTRICTS, WATER } from '@/lib/services/farmSchema'
import { FormError } from './AuthShell'
import { num, pick, type Lang } from '@/lib/i18n/text'

const WATER_LABEL = { tubewell: 'Tube well · টিউবওয়েল', canal: 'Canal · খাল', river: 'River · নদী', rain: 'Rain · বৃষ্টি' }

export default function FarmForm({ lang = 'en' }: { lang?: Lang }) {
  const t = pick(lang)
  const half = (label: string) => (lang === 'bn' ? label.split(' · ')[1] : label)
  const [position, setPosition] = useState({ lat: '', lng: '' })
  const [boundary, setBoundary] = useState<Point[]>([])
  const [area, setArea] = useState('')
  const at: Point | null = Number(position.lat) && Number(position.lng) ? [Number(position.lat), Number(position.lng)] : null

  const moveTo = ([lat, lng]: Point) => setPosition({ lat: lat.toFixed(5), lng: lng.toFixed(5) })
  // A boundary belongs to where it was drawn: choosing the position any other way drops it.
  function place(point: Point) {
    moveTo(point)
    setBoundary([])
  }
  function draw(corners: Point[]) {
    setBoundary(corners)
    if (corners.length < 3) return
    moveTo(centre(corners))
    setArea(String(Math.max(1, Math.round(areaDecimals(corners) * 10) / 10)))
  }
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  function locate() {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => place([coords.latitude, coords.longitude]),
      () => setError(t('Location is not available. Type the coordinates instead. · অবস্থান পাওয়া যায়নি', 'অবস্থান পাওয়া যায়নি। অক্ষাংশ ও দ্রাঘিমাংশ লিখুন')),
    )
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const response = await fetch('/api/farms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null)
    if (response?.ok) return window.location.assign('/dashboard')
    setError(t('Could not save. Check the values: the location must be in Bangladesh. · তথ্যগুলো দেখুন', 'রাখা যায়নি। তথ্যগুলো দেখুন: অবস্থান বাংলাদেশের ভেতরে হতে হবে'))
    setBusy(false)
  }

  const label = 'grid gap-1.5 text-[14px] font-medium'
  return (
    <form method="post" onSubmit={submit} className="card grid gap-4">
      <FormError message={error} />
      <label className={label}>{t('Plot name · জমির নাম', 'জমির নাম')} <input className="form-input" name="name" required minLength={2} maxLength={60} /></label>
      <label className={label}>{t('District · জেলা', 'জেলা')}
        <select className="form-input" name="district">{DISTRICTS.map((d) => <option key={d} value={d}>{t<string>(d, districtBn(d))}</option>)}</select>
      </label>
      <button type="button" onClick={locate} className="btn-secondary">{t('Use my location · আমার অবস্থান', 'আমার অবস্থান নিন')}</button>
      <PlotPicker position={at} corners={boundary} lang={lang} onPoint={place} onCorners={draw} />
      <input type="hidden" name="boundary" value={boundary.length >= 3 ? JSON.stringify(boundary) : ''} />
      <div className="grid grid-cols-2 gap-3">
        {(['lat', 'lng'] as const).map((k) => (
          <label key={k} className={label}>{k === 'lat' ? t('Latitude', 'অক্ষাংশ') : t('Longitude', 'দ্রাঘিমাংশ')}
            <input className="form-input" name={k} required inputMode="decimal" value={position[k]} onChange={(e) => { setPosition({ ...position, [k]: e.target.value }); setBoundary([]) }} />
          </label>
        ))}
      </div>
      <label className={label}>{t('Area in decimals · শতাংশ', 'জমির পরিমাণ (শতাংশ)')} <input className="form-input" name="areaDecimal" type="number" min={1} step="any" required value={area} onChange={(e) => setArea(e.target.value)} aria-describedby="area-bigha" />
        <span id="area-bigha" className="text-[13px] font-normal text-[var(--ink-3)]">{Number(area) > 0 ? t(`About ${decimalsToBigha(Number(area)).toFixed(2)} bigha (1 bigha = 33 decimals = 1338 m²)`, `প্রায় ${num(lang, decimalsToBigha(Number(area)), 2)} বিঘা (১ বিঘা = ৩৩ শতাংশ)`) : t('1 bigha = 33 decimals', '১ বিঘা = ৩৩ শতাংশ')}</span></label>
      <label className={label}>{t('Irrigation water · সেচের পানি', 'সেচের পানি')}
        <select className="form-input" name="irrigationSource">{WATER.map((w) => <option key={w} value={w}>{half(WATER_LABEL[w])}</option>)}</select>
      </label>
      <label className={label}>{t('Soil pH, if tested · মাটির pH', 'মাটির pH (পরীক্ষা করা থাকলে)')} <input className="form-input" name="soilPh" type="number" min={3} max={10} step="0.1" /></label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="canalContaminated" /> {t('Factory waste reaches our water · পানিতে কারখানার বর্জ্য আসে', 'পানিতে কারখানার বর্জ্য আসে')}</label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="neighbourSameProblem" /> {t('Neighbours have the same damage · পাশের জমিতেও একই সমস্যা', 'পাশের জমিতেও একই সমস্যা')}</label>
      <button className="btn-primary" disabled={busy} style={{ minHeight: 48 }}>{busy ? t('Saving…', 'রাখা হচ্ছে…') : t('Save plot', 'জমি রাখুন')}</button>
    </form>
  )
}
