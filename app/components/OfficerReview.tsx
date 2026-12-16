'use client'
import { useState } from 'react'

const CAUSES = [['biotic', 'Disease'], ['abiotic', 'Smoke or chemical'], ['heavy_metal', 'Heavy metal'], ['healthy', 'Healthy'], ['unclear', "Can't tell"]] as const
const METHODS = [['field_visual', 'Looked at the field'], ['officer_visit', 'Officer visit'], ['lab_test', 'Lab test']] as const
const APP: Record<string, string> = { biotic: 'disease signs', abiotic: 'smoke or chemical signs', heavy_metal: 'heavy metal signs', unknown: '"not sure"' }

/** The officer picks a finding first; only then does the page show what the app said. */
export default function OfficerReview({ scanId }: { scanId: string }) {
  const [method, setMethod] = useState<string>('field_visual')
  const [revealed, setRevealed] = useState<{ cause: string; app: { primaryCause: string; spraySuppressed: boolean } }>()
  const [error, setError] = useState<string>()

  async function save(cause: string) {
    setError(undefined)
    const response = await fetch(`/api/scans/${scanId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cause, method }),
    }).catch(() => null)
    if (!response?.ok) return setError('Could not save. Try again.')
    setRevealed({ cause, app: (await response.json()).app })
  }

  if (revealed) {
    const agree = revealed.cause === revealed.app.primaryCause
    return (
      <p role="status" className="m-0 text-[14px]">
        Saved. The app had said {APP[revealed.app.primaryCause] ?? revealed.app.primaryCause}{revealed.app.spraySuppressed ? ' and advised against spraying' : ''}.{' '}
        {['healthy', 'unclear'].includes(revealed.cause) ? '' : agree ? 'You agree.' : 'You disagree; your finding is what counts.'}
      </p>
    )
  }
  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-[13px]">How did you check?
        <select className="form-input" value={method} onChange={(e) => setMethod(e.target.value)}>
          {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Your finding">
        {CAUSES.map(([value, label]) => <button key={value} type="button" className="btn-ghost" onClick={() => save(value)}>{label}</button>)}
      </div>
      {error && <p role="alert" className="m-0 text-[13px]">{error}</p>}
    </div>
  )
}
