import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { setActive } from '@/lib/services/team'

const schema = z.object({ active: z.boolean() })

/** Switch a field or officer account off (e.g. after the event) or back on. */
export const PATCH = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  if (session.role !== 'admin') return fail('forbidden', 403)
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  return (await setActive((await params).id, parsed.data.active)) ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})
