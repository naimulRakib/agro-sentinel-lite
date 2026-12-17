import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { createStaff, listStaff, staffSchema } from '@/lib/services/team'

export const GET = authed(async (session) => {
  if (session.role !== 'admin') return fail('forbidden', 403)
  return NextResponse.json({ staff: await listStaff() })
})

/** An admin creates a field worker or officer account and hands over the password in person. */
export const POST = authed(async (session, request) => {
  if (session.role !== 'admin') return fail('forbidden', 403)
  const parsed = staffSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const created = await createStaff(parsed.data)
  return created ? NextResponse.json(created, { status: 201 }) : fail('exists', 409)
})
