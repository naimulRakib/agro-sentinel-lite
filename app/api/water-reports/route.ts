import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { dhakaDay } from '@/lib/engine/time'

const flag = z.boolean().default(false)
const schema = z.object({ farmId: z.string().min(1).max(40), source: z.enum(['canal', 'river', 'pond', 'other']), colour: flag, odour: flag, fishKill: flag })
  .refine((v) => v.colour || v.odour || v.fishKill, 'tick at least one sign')

/** A farmer's report of polluted water. Nearby farmers see it without a name or place. */
export const POST = authed(async (session, request) => {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const { farmId, source, ...signs } = parsed.data
  if (!(await db.farm.findFirst({ where: { id: farmId, userId: session.userId } }))) return fail('not_found', 404)
  const now = new Date()
  const day = dhakaDay(now)
  // One per plot, source and day: sending again corrects it and cannot inflate the count.
  await db.waterReport.upsert({
    where: { farmId_source_day: { farmId, source, day } },
    create: { farmId, source, day, at: now, ...signs },
    update: { at: now, ...signs },
  })
  return NextResponse.json({ ok: true }, { status: 201 })
})
