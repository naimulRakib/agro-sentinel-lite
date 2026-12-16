import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'

const schema = z.object({ cause: z.enum(['biotic', 'abiotic', 'heavy_metal']) })

/** The farmer records what an agriculture officer or lab found for their own scan. */
export const POST = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const { count } = await db.scan.updateMany({
    where: { id: (await params).id, userId: session.userId, verifiedAt: null }, // a blind officer label is not overwritten
    data: { officerCause: parsed.data.cause },
  })
  return count ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})
