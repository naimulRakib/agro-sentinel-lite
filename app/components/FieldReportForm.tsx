'use client'
import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { shrink } from '@/lib/client/shrink'
import { CATEGORIES, CATEGORY_NAME, COMPASS, GPS_GOOD_ENOUGH_M, MEASURE_NAME, MEASURES, SEVERITY_NAME, STAGES, WATER_COLOURS, type Category, type MeasureKey } from '@/lib/services/fieldSchema'
import { pick, type Lang } from '@/lib/i18n/text'
import { FormError } from './AuthShell'

const PointPicker = dynamic(() => import('./PointPicker'), { ssr: false })

const CHOICES: Partial<Record<MeasureKey, readonly string[]>> = { waterColour: WATER_COLOURS, smokeFrom: COMPASS, growthStage: STAGES }
const CHOICE_NAME: Record<string, [string, string]> = {
  clear: ['Clear', 'পরিষ্কার'], green: ['Green', 'সবুজ'], brown: ['Brown', 'বাদামি'], black: ['Black', 'কালো'], other: ['Other', 'অন্য'],
  seedling: ['Seedling', 'চারা'], tillering: ['Tillering', 'কুশি'], panicle: ['Panicle starting', 'থোড়'], flowering: ['Flowering', 'ফুল'], ripening: ['Ripening', 'পাকা'],
  N: ['North', 'উত্তর'], NE: ['North-east', 'উত্তর-পূর্ব'], E: ['East', 'পূর্ব'], SE: ['South-east', 'দক্ষিণ-পূর্ব'], S: ['South', 'দক্ষিণ'], SW: ['South-west', 'দক্ষিণ-পশ্চিম'], W: ['West', 'পশ্চিম'], NW: ['North-west', 'উত্তর-পশ্চিম'],
}
const RANGE: Partial<Record<MeasureKey, [number, number, string]>> = { soilPh: [3, 10, '0.1'], soilEc: [0, 20, '0.1'], plantsAffectedPct: [0, 100, '1'] }

// Not crypto.randomUUID: that needs HTTPS, and a phone on the local network has none.
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`

export default function FieldReportForm({ lang = 'en' }: { lang?: Lang }) {
  const t = pick(lang)
  const at = lang === 'bn' ? 1 : 0
  const [position, setPosition] = useState({ lat: '', lng: '', accuracyM: '', locatedBy: 'typed' })
  const [category, setCategory] = useState<Category>(CATEGORIES[0])
  const [showMap, setShowMap] = useState(false)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const clientId = useRef<string>(undefined)

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5), accuracyM: String(Math.round(p.coords.accuracy)), locatedBy: 'gps' })
        if (p.coords.accuracy > GPS_GOOD_ENOUGH_M) setShowMap(true)
      },
      () => { setError(t('Could not read the location. Tap the map or type it instead.', 'অবস্থান পাওয়া যায়নি। মানচিত্রে চাপ দিন বা নিজে লিখুন।')); setShowMap(true) },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setBusy(true)
    setError(undefined)
    const photo = data.get('image') as File
    try {
      if (photo.size) data.set('image', await shrink(photo), 'photo.jpg')
      else data.delete('image')
    } catch {
      setError(t('Could not read this photo.', 'ছবিটি পড়া যায়নি।'))
      return setBusy(false)
    }
    // Kept until the server has it, so sending again cannot make a second report.
    data.set('clientId', (clientId.current ??= newId()))
    const response = await fetch('/api/field-reports', { method: 'POST', body: data }).catch(() => null)
    if (response?.ok) return window.location.reload()
    const code = response?.status === 400 ? (await response.json().catch(() => ({}))).error : null
    setError(code === 'measure' ? t('Check the measurements: one is outside the possible range.', 'মাপগুলো দেখুন: একটি সম্ভাব্য সীমার বাইরে।') : code ? t('Check the location: it must be in Bangladesh.', 'অবস্থান দেখুন: বাংলাদেশের ভেতরে হতে হবে।') : t('Could not send. Your entry is still here; try again.', 'পাঠানো যায়নি। লেখা রয়ে গেছে; আবার চেষ্টা করুন।'))
    setBusy(false)
  }

  return (
    <form method="post" onSubmit={submit} className="card grid gap-4">
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('New observation', 'নতুন পর্যবেক্ষণ')}</h2>
      <FormError message={error} />
      <label className="grid gap-1.5 text-[14px] font-medium">{t('What is it about?', 'কী বিষয়ে?')}
        <select className="form-input" name="category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_NAME[c][at]}</option>)}</select>
      </label>
      <label className="grid gap-1.5 text-[14px] font-medium">{t('How serious?', 'কতটা গুরুতর?')}
        <select className="form-input" name="severity">{SEVERITY_NAME.map((s, i) => <option key={s[0]} value={i + 1}>{s[at]}</option>)}</select>
      </label>
      {MEASURES[category].length > 0 && (
        <fieldset className="m-0 grid gap-3 border-0 p-0 sm:grid-cols-2">
          <legend className="mb-2 text-[14px] font-medium">{t('Measurements (optional; leave blank if not measured)', 'মাপ (ঐচ্ছিক; না মাপলে খালি রাখুন)')}</legend>
          {MEASURES[category].map((key) => {
            const label = MEASURE_NAME[key][at]
            const choices = CHOICES[key]
            const range = RANGE[key]
            if (key === 'waterOdour' || key === 'fishKill') {
              return <label key={key} className="flex items-center gap-2 text-[14px]" style={{ minHeight: 40 }}><input type="checkbox" name={`m_${key}`} value="yes" /> {label}</label>
            }
            return (
              <label key={key} className="grid gap-1.5 text-[14px] font-medium">{label}
                {choices
                  ? <select className="form-input" name={`m_${key}`} defaultValue=""><option value="">{t('Not recorded', 'লেখা হয়নি')}</option>{choices.map((c) => <option key={c} value={c}>{CHOICE_NAME[c]?.[at] ?? c}</option>)}</select>
                  : <input className="form-input" name={`m_${key}`} type="number" inputMode="decimal" min={range?.[0]} max={range?.[1]} step={range?.[2]} />}
              </label>
            )
          })}
        </fieldset>
      )}
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Note', 'মন্তব্য')}
        <textarea className="form-input" name="note" maxLength={500} rows={3} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={locate}>{t('Use my location', 'আমার অবস্থান')}</button>
        <button type="button" className="btn-ghost" aria-expanded={showMap} onClick={() => setShowMap((v) => !v)}>{showMap ? t('Hide the map', 'মানচিত্র লুকান') : t('Place on the map', 'মানচিত্রে বসান')}</button>
      </div>
      {position.locatedBy === 'gps' && Number(position.accuracyM) > GPS_GOOD_ENOUGH_M && (
        <p role="status" className="alert alert-warning m-0">{t(`GPS is only accurate to about ${position.accuracyM} m here. Tap the map where you are for a better position.`, `এখানে GPS প্রায় ${position.accuracyM} মিটার পর্যন্ত ভুল হতে পারে। ভালো অবস্থানের জন্য মানচিত্রে চাপ দিন।`)}</p>
      )}
      {showMap && <PointPicker lang={lang} position={position.lat && position.lng && Number.isFinite(+position.lat) && Number.isFinite(+position.lng) ? [+position.lat, +position.lng] : null} onPoint={([la, ln]) => setPosition({ lat: la.toFixed(5), lng: ln.toFixed(5), accuracyM: '', locatedBy: 'map' })} />}
      <div className="grid grid-cols-2 gap-3">
        {(['lat', 'lng'] as const).map((k) => (
          <label key={k} className="grid gap-1.5 text-[14px] font-medium">{k === 'lat' ? t('Latitude', 'অক্ষাংশ') : t('Longitude', 'দ্রাঘিমাংশ')}
            <input className="form-input" name={k} required inputMode="decimal" value={position[k]} onChange={(e) => setPosition({ ...position, [k]: e.target.value, accuracyM: '', locatedBy: 'typed' })} />
          </label>
        ))}
      </div>
      <input type="hidden" name="accuracyM" value={position.accuracyM} />
      <input type="hidden" name="locatedBy" value={position.locatedBy} />
      {position.locatedBy === 'map' && <p className="m-0 text-[13px] text-[var(--ink-3)]">{t('Placed on the map.', 'মানচিত্রে বসানো হয়েছে।')}</p>}
      {position.accuracyM && Number(position.accuracyM) <= GPS_GOOD_ENOUGH_M && <p className="m-0 text-[13px] text-[var(--ink-3)]">{t(`GPS accuracy about ${position.accuracyM} m`, `GPS নির্ভুলতা প্রায় ${position.accuracyM} মিটার`)}</p>}
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Photo (optional)', 'ছবি (ঐচ্ছিক)')}
        <input className="form-input" type="file" name="image" accept="image/*" capture="environment" />
      </label>
      <button className="btn-primary" disabled={busy} style={{ minHeight: 48 }}>{t('Send for approval', 'অনুমোদনের জন্য পাঠান')}</button>
    </form>
  )
}
