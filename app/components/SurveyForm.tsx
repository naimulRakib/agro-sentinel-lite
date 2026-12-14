'use client'
import { useState } from 'react'

const QUESTIONS = [
  ['smokeSeen', 'Did you see smoke over the field this week?', 'এই সপ্তাহে জমিতে ধোঁয়া দেখেছেন?'],
  ['waterColorChange', 'Has the irrigation water changed colour?', 'সেচের পানির রং বদলেছে?'],
  ['neighbourSprayed', 'Did a neighbour spray nearby in the last few hours?', 'পাশের জমিতে কি কিছুক্ষণ আগে স্প্রে হয়েছে?'],
] as const

export default function SurveyForm({ farms }: { farms: { id: string; name: string }[] }) {
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const response = await fetch('/api/surveys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null)
    setMessage(response?.ok ? 'Saved for this week. · এই সপ্তাহের উত্তর রাখা হয়েছে' : 'Could not save. Try again. · আবার চেষ্টা করুন')
  }

  return (
    <form method="post" onSubmit={submit} onChange={() => setMessage(undefined)} className="card grid gap-4">
      <label className="grid gap-1.5 text-[14px] font-medium">Plot · জমি
        <select className="form-input" name="farmId">{farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      </label>
      {QUESTIONS.map(([name, en, bn]) => (
        <label key={name} className="flex gap-3 text-[15px]"><input type="checkbox" name={name} /> <span>{en}<br /><span lang="bn">{bn}</span></span></label>
      ))}
      <button className="btn-primary" style={{ minHeight: 48 }}>Save answers</button>
      <p role="status" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
