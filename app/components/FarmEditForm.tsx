'use client'
import { useState } from 'react'
import { WATER } from '@/lib/services/farmSchema'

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

export default function FarmEditForm({ farm }: { farm: Plot }) {
  const [message, setMessage] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const response = await fetch(`/api/farms/${farm.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null)
    setMessage(response?.ok ? 'Saved. · রাখা হয়েছে' : 'Could not save. · আবার চেষ্টা করুন')
  }

  const label = 'grid gap-1.5 text-[14px] font-medium'
  return (
    <form method="post" onSubmit={submit} onChange={() => setMessage(undefined)} className="card grid gap-4">
      <label className={label}>Plot name · জমির নাম <input className="form-input" name="name" defaultValue={farm.name} required minLength={2} maxLength={60} /></label>
      <label className={label}>Irrigation water · সেচের পানি
        <select className="form-input" name="irrigationSource" defaultValue={farm.irrigationSource}>{WATER.map((w) => <option key={w}>{w}</option>)}</select>
      </label>
      <label className={label}>Soil pH, if tested · মাটির pH <input className="form-input" name="soilPh" type="number" min={3} max={10} step="0.1" defaultValue={farm.soilPh ?? ''} /></label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="canalContaminated" defaultChecked={farm.canalContaminated} /> Factory waste reaches our water · পানিতে কারখানার বর্জ্য আসে</label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="neighbourSameProblem" defaultChecked={farm.neighbourSameProblem} /> Neighbours have the same damage · পাশের জমিতেও একই সমস্যা</label>
      <fieldset className="grid gap-3 border-0 p-0">
        <legend className="text-[14px] font-semibold">Money at stake, optional · টাকার হিসাব (ইচ্ছামতো)</legend>
        <label className={label}>Price per maund, BDT · প্রতি মণের দাম <input className="form-input" name="pricePerMaund" type="number" min={1} step="1" defaultValue={farm.pricePerMaund ?? ''} /></label>
        <label className={label}>Expected yield from this plot, maunds · আনুমানিক ফলন (মণ) <input className="form-input" name="expectedMaund" type="number" min={1} step="1" defaultValue={farm.expectedMaund ?? ''} /></label>
        <label className={label}>Cost of one spray on this plot, BDT · একবার স্প্রের খরচ <input className="form-input" name="sprayCostBdt" type="number" min={1} step="1" defaultValue={farm.sprayCostBdt ?? ''} /></label>
      </fieldset>
      <button className="btn-primary" style={{ minHeight: 48 }}>Save changes</button>
      <p role="status" className="m-0 text-[14px]">{message}</p>
    </form>
  )
}
