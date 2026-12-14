'use client'
import { useState } from 'react'

export default function SprayLog({ farmId }: { farmId: string }) {
  const [message, setMessage] = useState<string>()

  async function record() {
    if (!window.confirm('Record that this plot was sprayed just now? · এইমাত্র স্প্রে করা হয়েছে?')) return
    const response = await fetch('/api/sprays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmId }),
    }).catch(() => null)
    if (response?.ok) return window.location.reload() // the spray window changes
    setMessage('Could not save. · আবার চেষ্টা করুন')
  }

  return (
    <div className="grid justify-items-start gap-1">
      <button type="button" className="btn-ghost" onClick={record}>I sprayed just now · স্প্রে করেছি</button>
      {message && <p role="status" className="m-0 text-[13px]">{message}</p>}
    </div>
  )
}
