'use client'
import { useRef, useState } from 'react'
import { shrink } from '@/lib/client/shrink'
import { CATEGORIES, CATEGORY_NAME, SEVERITY_NAME } from '@/lib/services/fieldSchema'
import { pick, type Lang } from '@/lib/i18n/text'
import { FormError } from './AuthShell'

// Not crypto.randomUUID: that needs HTTPS, and a phone on the local network has none.
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`

export default function FieldReportForm({ lang = 'en' }: { lang?: Lang }) {
  const t = pick(lang)
  const at = lang === 'bn' ? 1 : 0
  const [position, setPosition] = useState({ lat: '', lng: '', accuracyM: '' })
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const clientId = useRef<string>(undefined)

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (p) => setPosition({ lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5), accuracyM: String(Math.round(p.coords.accuracy)) }),
      () => setError(t('Could not read the location. Type it instead.', 'অবস্থান পাওয়া যায়নি। নিজে লিখুন।')),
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
    setError(response?.status === 400 ? t('Check the location: it must be in Bangladesh.', 'অবস্থান দেখুন: বাংলাদেশের ভেতরে হতে হবে।') : t('Could not send. Your entry is still here; try again.', 'পাঠানো যায়নি। লেখা রয়ে গেছে; আবার চেষ্টা করুন।'))
    setBusy(false)
  }

  return (
    <form method="post" onSubmit={submit} className="card grid gap-4">
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('New observation', 'নতুন পর্যবেক্ষণ')}</h2>
      <FormError message={error} />
      <label className="grid gap-1.5 text-[14px] font-medium">{t('What is it about?', 'কী বিষয়ে?')}
        <select className="form-input" name="category">{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_NAME[c][at]}</option>)}</select>
      </label>
      <label className="grid gap-1.5 text-[14px] font-medium">{t('How serious?', 'কতটা গুরুতর?')}
        <select className="form-input" name="severity">{SEVERITY_NAME.map((s, i) => <option key={s[0]} value={i + 1}>{s[at]}</option>)}</select>
      </label>
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Note', 'মন্তব্য')}
        <textarea className="form-input" name="note" maxLength={500} rows={3} />
      </label>
      <button type="button" className="btn-secondary justify-self-start" onClick={locate}>{t('Use my location', 'আমার অবস্থান')}</button>
      <div className="grid grid-cols-2 gap-3">
        {(['lat', 'lng'] as const).map((k) => (
          <label key={k} className="grid gap-1.5 text-[14px] font-medium">{k === 'lat' ? t('Latitude', 'অক্ষাংশ') : t('Longitude', 'দ্রাঘিমাংশ')}
            <input className="form-input" name={k} required inputMode="decimal" value={position[k]} onChange={(e) => setPosition({ ...position, [k]: e.target.value, accuracyM: '' })} />
          </label>
        ))}
      </div>
      <input type="hidden" name="accuracyM" value={position.accuracyM} />
      {position.accuracyM && <p className="m-0 text-[13px] text-[var(--ink-3)]">{t(`GPS accuracy about ${position.accuracyM} m`, `GPS নির্ভুলতা প্রায় ${position.accuracyM} মিটার`)}</p>}
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Photo (optional)', 'ছবি (ঐচ্ছিক)')}
        <input className="form-input" type="file" name="image" accept="image/*" capture="environment" />
      </label>
      <button className="btn-primary" disabled={busy} style={{ minHeight: 48 }}>{t('Send for approval', 'অনুমোদনের জন্য পাঠান')}</button>
    </form>
  )
}
