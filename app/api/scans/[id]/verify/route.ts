import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { CAUSES, canLabel, METHODS, verifyScan } from '@/lib/services/officer'

const schema = z.object({ cause: z.enum(CAUSES), method: z.enum(METHODS) })

/** An agriculture officer or field worker labels a shared scan in their district blind; the app's answer comes back only after. */
export const POST = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  if (!canLabel(session.role)) return fail('forbidden', 403)
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const revealed = await verifyScan(session, (await params).id, parsed.data.cause, parsed.data.method)
  return revealed ? NextResponse.json({ ok: true, app: revealed }) : fail('not_found', 404)
})
