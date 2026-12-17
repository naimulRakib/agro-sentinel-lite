import 'server-only'
import { db } from '@/lib/db'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextResponse } from 'next/server'
import { readSession, SESSION_COOKIE, SESSION_SECONDS, signSession, type Session } from './token'

/** A valid cookie is not enough: the account may have been deleted or switched off since it was issued. */
export async function getSession(): Promise<Session | null> {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!session) return null
  return (await db.user.count({ where: { id: session.userId, disabledAt: null } })) ? session : null
}

/** For pages: send signed-out visitors to the login page. */
export async function requireSession(): Promise<Session> {
  return (await getSession()) ?? redirect('/login')
}

export async function withSessionCookie(response: NextResponse, request: Request, session: Session) {
  response.cookies.set(SESSION_COOKIE, await signSession(session), {
    httpOnly: true,
    sameSite: 'lax',
    // Follows the request, so a phone on the same Wi-Fi can use a laptop demo over http.
    secure: (request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol).startsWith('https'),
    path: '/',
    maxAge: SESSION_SECONDS,
  })
  return response
}
