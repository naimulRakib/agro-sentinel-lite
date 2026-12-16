import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'

const schema = z.object({ farmId: z.string().min(1).max(40), product: z.string().trim().max(80).default(''), shared: z.boolean().default(false) })

/** "I sprayed today": starts the re-entry interval and warns close neighbours' scans about drift. */
export const POST = authed(async (session, request) => {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const { farmId, product, shared } = parsed.data
  if (!(await db.farm.findFirst({ where: { id: farmId, userId: session.userId } }))) return fail('not_found', 404)
  if ((await db.sprayEvent.count({ where: { farmId: farmId } })) >= 2000) return fail('limit', 409)
  await db.sprayEvent.create({ data: { farmId, product, shared, at: new Date() } })
  return NextResponse.json({ ok: true }, { status: 201 })
})
