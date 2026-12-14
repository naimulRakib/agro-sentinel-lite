'use client'
import { useState } from 'react'
import { FormError } from './AuthShell'

/** Shrinks the photo before upload. Re-encoding also drops camera metadata such as GPS. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', 0.85))
}

export default function ScanForm({ farms }: { farms: { id: string; name: string }[] }) {
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setBusy(true)
    setError(undefined)
    try {
      data.set('image', await shrink(data.get('image') as File), 'leaf.jpg')
      const response = await fetch('/api/scans', { method: 'POST', body: data })
      const body = await response.json().catch(() => ({}))
      if (response.ok) return window.location.assign(`/scan/${body.id}`)
      setError(body.error === 'rate' ? 'Too many scans. Wait a few minutes. · কিছুক্ষণ পরে চেষ্টা করুন' : 'The scan failed. Try again. · আবার চেষ্টা করুন')
    } catch {
      setError('Could not read or send this photo. · ছবিটি পাঠানো যায়নি')
    }
    setBusy(false)
  }

  return (
    <form method="post" onSubmit={submit} className="card grid gap-4">
      <FormError message={error} />
      <label className="grid gap-1.5 text-[14px] font-medium">Plot · জমি
        <select className="form-input" name="farmId">{farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      </label>
      <label className="grid gap-1.5 text-[14px] font-medium">Leaf photo · পাতার ছবি
        <input className="form-input" type="file" name="image" accept="image/*" capture="environment" required />
      </label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="consentShare" /> <span>Share this result without my name for area alerts<br /><span lang="bn">আমার নাম ছাড়া ফলাফলটি এলাকার সতর্কতার জন্য দিন</span></span></label>
      <button className="btn-primary" disabled={busy} style={{ minHeight: 48 }}>
        {busy ? 'ছবি ও বাতাস দেখা হচ্ছে…' : 'Check this leaf · পরীক্ষা করুন'}
      </button>
    </form>
  )
}
