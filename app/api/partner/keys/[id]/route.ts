import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { revokeBuyer } from '@/lib/services/partners'

export const DELETE = authed<{ params: Promise<{ id: string }> }>(async (session, _request, { params }) => {
  const { count } = await revokeBuyer(session.userId, (await params).id)
  return count ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})
