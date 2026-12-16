'use client'
export default function RevokeKey({ id }: { id: string }) {
  return (
    <button type="button" className="btn-ghost" onClick={async () => {
      const response = await fetch(`/api/partner/keys/${id}`, { method: 'DELETE' }).catch(() => null)
      if (response?.ok) window.location.reload()
    }}>Revoke</button>
  )
}
