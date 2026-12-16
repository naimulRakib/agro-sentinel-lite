'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { queueScan, queuedScans, scanForm, sendQueued } from '@/lib/client/scanQueue'
import { FormError } from './AuthShell'
import { pick, type Lang } from '@/lib/i18n/text'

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

export default function ScanForm({ farms, lang = 'en' }: { farms: { id: string; name: string }[]; lang?: Lang }) {
  const t = pick(lang)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(0)
  const [notice, setNotice] = useState<string>()
  const sending = useRef(false) // "online" can fire again while a send is running

  const flush = useCallback(async () => {
    if (sending.current) return
    sending.current = true
    try {
      const sent = navigator.onLine ? await sendQueued() : 0
      if (sent) setNotice(t(`${sent} saved photo(s) sent. See the dashboard. · ছবি পাঠানো হয়েছে`, `${sent}টি রাখা ছবি পাঠানো হয়েছে। ড্যাশবোর্ড দেখুন।`))
      setWaiting((await queuedScans()).length)
    } catch {
      // private browsing can disable storage; scanning online still works
    }
    sending.current = false
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- the language changes only with a full reload

  useEffect(() => {
    void flush()
    window.addEventListener('online', flush)
    return () => window.removeEventListener('online', flush)
  }, [flush])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setError(undefined)
    setNotice(undefined)
    let scan
    try {
      scan = { farmId: String(data.get('farmId')), consentShare: data.get('consentShare') === 'on', image: await shrink(data.get('image') as File) }
    } catch {
      setError(t('Could not read this photo. · ছবিটি পড়া যায়নি', 'ছবিটি পড়া যায়নি'))
      return setBusy(false)
    }
    const response = await fetch('/api/scans', { method: 'POST', body: scanForm(scan) }).catch(() => null)
    if (response) {
      const body = await response.json().catch(() => ({}))
      if (response.ok) return window.location.assign(`/scan/${body.id}`)
      setError(body.error === 'rate' ? t('Too many scans. Wait a few minutes. · কিছুক্ষণ পরে চেষ্টা করুন', 'অনেকবার পরীক্ষা হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন') : t('The scan failed. Try again. · আবার চেষ্টা করুন', 'পরীক্ষা হয়নি। আবার চেষ্টা করুন'))
    } else {
      try {
        await queueScan({ ...scan, savedAt: Date.now() })
        form.reset()
        setNotice(t('No connection. The photo is saved and will be sent from this page when you are online. · ছবিটি রাখা হয়েছে', 'সংযোগ নেই। ছবিটি রাখা হয়েছে; অনলাইনে এলে এই পাতা থেকে পাঠানো হবে।'))
        await flush()
      } catch {
        setError(t('No connection, and the photo could not be saved. · পাঠানো যায়নি', 'সংযোগ নেই, ছবিটিও রাখা যায়নি'))
      }
    }
    setBusy(false)
  }

  return (
    <form method="post" onSubmit={submit} className="card grid gap-4">
      <FormError message={error} />
      {notice && <p role="status" className="alert alert-info m-0">{notice}</p>}
      {waiting > 0 && <p className="m-0 text-[14px]">{t(`${waiting} photo(s) waiting to be sent. · অপেক্ষায় আছে`, `${waiting}টি ছবি পাঠানোর অপেক্ষায়`)}</p>}
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Plot · জমি', 'জমি')}
        <select className="form-input" name="farmId">{farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      </label>
      <label className="grid gap-1.5 text-[14px] font-medium">{t('Leaf photo · পাতার ছবি', 'পাতার ছবি')}
        <input className="form-input" type="file" name="image" accept="image/*" capture="environment" required />
      </label>
      <label className="flex gap-2 text-[14px]"><input type="checkbox" name="consentShare" /> <span>{lang === 'en' && <>Share this result without my name for area alerts<br /></>}<span lang="bn">আমার নাম ছাড়া ফলাফলটি এলাকার সতর্কতার জন্য দিন</span></span></label>
      <button className="btn-primary" disabled={busy} style={{ minHeight: 48 }}>
        {busy ? 'ছবি ও বাতাস দেখা হচ্ছে…' : t('Check this leaf · পরীক্ষা করুন', 'পরীক্ষা করুন')}
      </button>
    </form>
  )
}
