'use client'
import { useState } from 'react'

const FIELDS = [['arsenic', 'Arsenic · আর্সেনিক'], ['cadmium', 'Cadmium · ক্যাডমিয়াম'], ['chromium', 'Chromium · ক্রোমিয়াম'], ['lead', 'Lead · সীসা']] as const

/** The farmer types what the laboratory report says, in mg/L. Leave a metal blank if it was not measured. */
export default function LabResultForm({ farmId }: { farmId: string }) {
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const response = await fetch('/api/lab-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmId, ...Object.fromEntries(new FormData(e.currentTarget)) }),
    }).catch(() => null)
    if (response?.ok) return window.location.reload()
    setMessage('Could not save. Enter the date and at least one value. · তারিখ ও অন্তত একটি মান দিন')
  }

  const label = 'grid gap-1.5 text-[14px] font-medium'
  return (
    <form onSubmit={submit} className="card grid gap-3">
      <h2 className="m-0 text-[1.1rem] font-semibold">Water test result · পানি পরীক্ষার ফল</h2>
      <p className="m-0 text-[13px] text-[var(--ink-2)]">Irrigation water only, in mg/L, as printed on the laboratory report. Leave a metal blank if it was not measured.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([name, text]) => <label key={name} className={label}>{text}<input className="form-input" name={name} type="number" min={0} max={1000} step="any" inputMode="decimal" /></label>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>Date tested · তারিখ <input className="form-input" name="takenOn" type="date" required max={new Date().toISOString().slice(0, 10)} /></label>
        <label className={label}>Laboratory, optional · ল্যাব <input className="form-input" name="lab" maxLength={80} /></label>
      </div>
      <button className="btn-primary" style={{ minHeight: 48 }}>Save result</button>
      <p role="status" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
