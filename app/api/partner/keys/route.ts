import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { BUYER_TYPES } from '@/lib/engine/feed'
import { createBuyer } from '@/lib/services/partners'

const schema = z.object({
  orgName: z.string().trim().min(2).max(80),
  orgType: z.enum(BUYER_TYPES),
  districts: z.array(z.string().trim().min(2).max(40)).max(20).default([]),
})

/** A dealer or admin issues a feed key for a partner organisation. The key is shown once. */
export const POST = authed(async (session, request) => {
  if (session.role !== 'dealer' && session.role !== 'admin') return fail('forbidden', 403)
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const created = await createBuyer(session.userId, parsed.data)
  return created ? NextResponse.json(created, { status: 201 }) : fail('too_many_keys', 429)
})
