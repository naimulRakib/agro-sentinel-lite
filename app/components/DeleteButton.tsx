'use client'
import { useState } from 'react'

export default function DeleteButton({ url, label, question }: { url: string; label: string; question: string }) {
  const [failed, setFailed] = useState(false)

  async function remove() {
    if (!window.confirm(question)) return
    const response = await fetch(url, { method: 'DELETE' }).catch(() => null)
    if (response?.ok) return window.location.assign('/dashboard')
    setFailed(true)
  }

  return (
    <div className="grid justify-items-start gap-1">
      <button type="button" className="btn-ghost" style={{ color: 'var(--danger)' }} onClick={remove}>{label}</button>
      {failed && <p role="alert" className="m-0 text-[13px]">Could not delete. · মুছতে পারা যায়নি</p>}
    </div>
  )
}
