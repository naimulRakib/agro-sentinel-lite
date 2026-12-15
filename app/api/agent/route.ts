import { NextResponse } from 'next/server'
import { z } from 'zod'
import { geminiModel } from '@/lib/agent/gemini'
import { ask } from '@/lib/agent/run'
import { plotTools } from '@/lib/agent/tools'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { allow } from '@/lib/rateLimit'
import { plotConditions, plotFacts } from '@/lib/services/conditions'

const schema = z.object({ farmId: z.string().min(1).max(40), question: z.string().trim().min(2).max(300) })

/** The assistant. `answer: null` means "not available": the client then uses keyword routing. */
export const POST = authed(async (session, request) => {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const farm = await db.farm.findFirst({ where: { id: parsed.data.farmId, userId: session.userId } })
  if (!farm) return fail('not_found', 404)
  const key = process.env.GEMINI_API_KEY
  if (!key) return NextResponse.json({ answer: null })
  if (!allow(`agent:${session.userId}`, 20, 3_600_000)) return fail('rate_limited', 429)

  const conditions = await plotConditions(farm)
  const result = await ask(parsed.data.question, plotTools(farm.id, conditions, await plotFacts(farm, conditions)), geminiModel(key), conditions.suppressed)
  return NextResponse.json({ answer: result?.text ?? null, used: result?.used ?? [] })
})
