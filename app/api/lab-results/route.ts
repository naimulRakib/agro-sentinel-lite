import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { labResultSchema } from '@/lib/services/farmSchema'

/** The farmer records what a laboratory reported for their irrigation water. */
export const POST = authed(async (session, request) => {
  const parsed = labResultSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  if (!(await db.farm.findFirst({ where: { id: parsed.data.farmId, userId: session.userId } }))) return fail('not_found', 404)
  if ((await db.labResult.count({ where: { farmId: parsed.data.farmId } })) >= 100) return fail('limit', 409)
  await db.labResult.create({ data: { ...parsed.data, lab: parsed.data.lab || null } })
  return NextResponse.json({ ok: true }, { status: 201 })
})
