import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { CAUSES, isOfficer, verifyScan } from '@/lib/services/officer'

const schema = z.object({ cause: z.enum(CAUSES) })

/** An agriculture officer confirms or corrects the cause of a shared scan in their district. */
export const POST = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  if (!isOfficer(session.role)) return fail('forbidden', 403)
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  return (await verifyScan(session, (await params).id, parsed.data.cause)) ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})
