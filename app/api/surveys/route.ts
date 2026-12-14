import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { surveySchema } from '@/lib/services/farmSchema'
import { isoWeek } from '@/lib/services/week'

export const POST = authed(async (session, request) => {
  const parsed = surveySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const { farmId, ...answers } = parsed.data
  if (!(await db.farm.findFirst({ where: { id: farmId, userId: session.userId } }))) return fail('not_found', 404)
  const weekIso = isoWeek(new Date())
  // createdAt records when these answers were given: the spray question expires after hours.
  await db.survey.upsert({ where: { farmId_weekIso: { farmId, weekIso } }, update: { ...answers, createdAt: new Date() }, create: { farmId, weekIso, ...answers } })
  return NextResponse.json({ weekIso })
})
