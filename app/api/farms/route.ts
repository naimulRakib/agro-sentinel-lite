import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { farmSchema } from '@/lib/services/farmSchema'

export const GET = authed(async (session) =>
  NextResponse.json(await db.farm.findMany({ where: { userId: session.userId } })))

export const POST = authed(async (session, request) => {
  const parsed = farmSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  if ((await db.farm.count({ where: { userId: session.userId } })) >= 20) return fail('limit', 409)
  const farm = await db.farm.create({ data: { ...parsed.data, userId: session.userId } })
  return NextResponse.json(farm, { status: 201 })
})
