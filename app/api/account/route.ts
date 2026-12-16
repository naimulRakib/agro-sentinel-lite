import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authed, fail } from '@/lib/auth/api'
import { SESSION_COOKIE } from '@/lib/auth/token'
import { db } from '@/lib/db'
import { allow } from '@/lib/rateLimit'
import { deleteAccount } from '@/lib/services/account'

const schema = z.object({ password: z.string().min(1).max(200) })

/** Deleting everything needs the password again, so a stolen session cannot do it. */
export const DELETE = authed<unknown>(async (session, request) => {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  if (!allow(`account-delete:${session.userId}`, 5, 10 * 60_000)) return fail('rate', 429)

  const user = await db.user.findUnique({ where: { id: session.userId } })
  if (!user) return fail('not_found', 404)
  if (!(await bcrypt.compare(parsed.data.password, user.passwordHash))) return fail('credentials', 401)

  await deleteAccount(user.id)
  const response = NextResponse.json({ ok: true })
  response.cookies.delete(SESSION_COOKIE)
  return response
})
