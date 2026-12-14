'use client'
import { useState } from 'react'
import { DISTRICTS, WATER } from '@/lib/services/farmSchema'
import { FormError } from './AuthShell'

const WATER_LABEL = { tubewell: 'Tube well · টিউবওয়েল', canal: 'Canal · খাল', river: 'River · নদী', rain: 'Rain · বৃষ্টি' }

export default function FarmForm() {
  const [position, setPosition] = useState({ lat: '', lng: '' })
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  function locate() {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setPosition({ lat: coords.latitude.toFixed(5), lng: coords.longitude.toFixed(5) }),
      () => setError('Location is not available. Type the coordinates instead. · অবস্থান পাওয়া যায়নি'),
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
    setError('Could not save. Check the values: the location must be in Bangladesh. · তথ্যগুলো দেখুন')
    setBusy(false)
  }

  const label = 'grid gap-1.5 text-[14px] font-medium'
  return (
    <form method="post" onSubmit={submit} className="card grid gap-4">
      <FormError message={error} />
      <label className={label}>Plot name · জমির নাম <input className="form-input" name="name" required minLength={2} maxLength={60} /></label>
      <label className={label}>District · জেলা
        <select className="form-input" name="district">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
      </label>
      <button type="button" onClick={locate} className="btn-secondary">Use my location · আমার অবস্থান</button>
      <div className="grid grid-cols-2 gap-3">
        {(['lat', 'lng'] as const).map((k) => (
          <label key={k} className={label}>{k === 'lat' ? 'Latitude' : 'Longitude'}
            <input className="form-input" name={k} required inputMode="decimal" value={position[k]} onChange={(e) => setPosition({ ...position, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <label className={label}>Area in decimals · শতাংশ <input className="form-input" name="areaDecimal" type="number" min={1} step="any" required /></label>
      <label className={label}>Irrigation water · সেচের পানি
        <select className="form-input" name="irrigationSource">{WATER.map((w) => <option key={w} value={w}>{WATER_LABEL[w]}</option>)}</select>
      </label>
      <label className={label}>Soil pH, if tested · মাটির pH <input className="form-input" name="soilPh" type="number" min={3} max={10} step="0.1" /></label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="canalContaminated" /> Factory waste reaches our water · পানিতে কারখানার বর্জ্য আসে</label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="neighbourSameProblem" /> Neighbours have the same damage · পাশের জমিতেও একই সমস্যা</label>
      <button className="btn-primary" disabled={busy} style={{ minHeight: 48 }}>{busy ? 'Saving…' : 'Save plot'}</button>
    </form>
  )
}
