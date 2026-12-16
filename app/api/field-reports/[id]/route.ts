import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { isOfficer } from '@/lib/services/officer'
import { districtScope } from '@/lib/services/field'

const schema = z.object({ status: z.enum(['verified', 'rejected']) })

/** A supervisor approves or rejects someone else's report, once. Only approved ones reach farmers. */
export const PATCH = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  if (!isOfficer(session.role)) return fail('forbidden', 403)
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const { count } = await db.fieldReport.updateMany({
    where: { id: (await params).id, status: 'submitted', userId: { not: session.userId }, ...(await districtScope(session)) },
    data: { status: parsed.data.status, reviewedById: session.userId, reviewedAt: new Date() },
  })
  return count ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})
