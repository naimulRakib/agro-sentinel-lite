'use client'
import { useState } from 'react'

const TYPES = [['government', 'Government (DoE, DAE)'], ['insurer', 'Insurer'], ['exporter', 'Exporter'], ['ngo', 'NGO or researcher']] as const

/** Issues a partner feed key. The key is shown once; only its hash is stored. */
export default function KeyManager() {
  const [key, setKey] = useState<string>()
  const [error, setError] = useState<string>()

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    const form = new FormData(e.currentTarget)
    const districts = String(form.get('districts') ?? '').split(',').map((d) => d.trim()).filter(Boolean)
    const response = await fetch('/api/partner/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgName: form.get('orgName'), orgType: form.get('orgType'), districts }),
    }).catch(() => null)
    if (!response?.ok) return setError(response?.status === 429 ? 'You have the maximum number of active keys. Revoke one first.' : 'Could not create the key. Check the form.')
    setKey((await response.json()).key)
  }

  return (
    <form onSubmit={submit} className="card grid gap-3">
      <h2 className="m-0 text-[1.1rem] font-semibold">Issue a feed key</h2>
      <label className="grid gap-1 text-[14px] font-medium">Organisation
        <input name="orgName" required minLength={2} maxLength={80} className="form-input" placeholder="e.g. Gazipur DAE office" />
      </label>
      <label className="grid gap-1 text-[14px] font-medium">Buyer type
        <select name="orgType" className="form-input">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <label className="grid gap-1 text-[14px] font-medium">Licensed districts (comma separated; empty for all)
        <input name="districts" className="form-input" placeholder="Dhaka, Gazipur" />
      </label>
      <button type="submit" className="btn-primary">Create key</button>
      {error && <p role="alert" className="m-0 text-[14px]">{error}</p>}
      {key && (
        <div role="status" className="alert alert-info m-0 grid gap-1">
          <p className="m-0 font-semibold">Copy this key now. It will not be shown again.</p>
          <code className="mono select-all break-all">{key}</code>
          <p className="m-0 text-[13px]">Reload the page to see it in the list.</p>
        </div>
      )}
    </form>
  )
}
