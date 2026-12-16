'use client'
import { useState } from 'react'

export default function FieldReview({ id }: { id: string }) {
  const [failed, setFailed] = useState(false)
  async function decide(status: 'verified' | 'rejected') {
    const response = await fetch(`/api/field-reports/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }).catch(() => null)
    if (response?.ok) return window.location.reload()
    setFailed(true)
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-secondary" onClick={() => decide('verified')}>Approve</button>
      <button type="button" className="btn-ghost" onClick={() => decide('rejected')}>Reject</button>
      {failed && <span role="status" className="text-[13px]">Could not save. Reload and try again.</span>}
    </div>
  )
}
