import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { exportAccount } from '@/lib/services/account'

export const GET = authed<unknown>(async (session) => {
  const data = await exportAccount(session.userId)
  if (!data) return fail('not_found', 404)
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="agrosentinel-my-data.json"', 'Cache-Control': 'no-store' },
  })
})
