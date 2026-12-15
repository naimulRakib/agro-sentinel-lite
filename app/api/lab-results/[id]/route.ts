import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'

export const DELETE = authed<{ params: Promise<{ id: string }> }>(async (session, _request, { params }) => {
  const { count } = await db.labResult.deleteMany({ where: { id: (await params).id, farm: { userId: session.userId } } })
  return count ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})
