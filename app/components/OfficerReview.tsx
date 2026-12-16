'use client'
import { useState } from 'react'

const OPTIONS = [['biotic', 'Disease'], ['abiotic', 'Smoke or chemical'], ['heavy_metal', 'Heavy metal']] as const

export default function OfficerReview({ scanId }: { scanId: string }) {
  const [message, setMessage] = useState<string>()
  const [done, setDone] = useState(false)

  async function save(cause: string) {
    const response = await fetch(`/api/scans/${scanId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cause }),
    }).catch(() => null)
    if (response?.ok) setDone(true)
    setMessage(response?.ok ? 'Saved.' : 'Could not save. Try again.')
  }

  return (
    <div className="grid gap-1">
      {!done && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Your finding">
          {OPTIONS.map(([value, label]) => <button key={value} type="button" className="btn-ghost" onClick={() => save(value)}>{label}</button>)}
        </div>
      )}
      <p role="status" className="m-0 text-[13px]">{message}</p>
    </div>
  )
}
