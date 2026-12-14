import 'server-only'
import { NextResponse } from 'next/server'
import { getSession } from './session'
import type { Session } from './token'

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

/** Wraps a route handler so it only runs for a signed-in user. */
export function authed<C>(handler: (session: Session, request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    const session = await getSession()
    return session ? handler(session, request, context) : fail('unauthorised', 401)
  }
}
