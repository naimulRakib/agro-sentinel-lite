import { NextResponse, type NextRequest } from 'next/server'
import { readSession, SESSION_COOKIE } from './lib/auth/token'

/** First check only. Pages and API routes verify the session again themselves. */
export async function proxy(request: NextRequest) {
  if (await readSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next()
  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = { matcher: ['/dashboard/:path*', '/scan/:path*', '/farm/:path*', '/survey', '/dealer', '/officer', '/field', '/account', '/admin/:path*'] }
