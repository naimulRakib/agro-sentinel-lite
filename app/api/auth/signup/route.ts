import { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { withSessionCookie } from '@/lib/auth/session'
import { signupSchema } from '@/lib/auth/validation'
import { db } from '@/lib/db'
import { allow } from '@/lib/rateLimit'

export async function POST(request: Request) {
  const parsed = signupSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'invalid' }, { status: 400 })
  const { password, ...data } = parsed.data
  if (!allow('signup', 30, 10 * 60_000)) return NextResponse.json({ error: 'rate' }, { status: 429 })

  try {
    // Public sign-up only ever creates farmers; dealer accounts are provisioned separately.
    const user = await db.user.create({ data: { ...data, role: 'farmer', passwordHash: await bcrypt.hash(password, 10) } })
    return withSessionCookie(NextResponse.json({ role: user.role }, { status: 201 }), request, { userId: user.id, role: user.role, name: user.name })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'exists' }, { status: 409 })
    }
    throw error
  }
}
