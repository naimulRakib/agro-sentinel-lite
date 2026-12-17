import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { withSessionCookie } from '@/lib/auth/session'
import { loginSchema } from '@/lib/auth/validation'
import { db } from '@/lib/db'
import { allow } from '@/lib/rateLimit'

// Compared against when the email is unknown, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'invalid' }, { status: 400 })

  // Per account, so guessing is slowed whatever address it comes from.
  if (!allow(`login:${parsed.data.email}`, 20, 10 * 60_000)) return NextResponse.json({ error: 'rate' }, { status: 429 })

  const user = await db.user.findUnique({ where: { email: parsed.data.email } })
  const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !ok) return NextResponse.json({ error: 'credentials' }, { status: 401 })
  if (user.disabledAt) return NextResponse.json({ error: 'disabled' }, { status: 403 })

  return withSessionCookie(NextResponse.json({ role: user.role }), request, { userId: user.id, role: user.role, name: user.name })
}
