import { NextResponse } from 'next/server'
import { SESSION_COOKIE } from '@/lib/auth/token'

export async function POST() {
  // A relative Location keeps the host the visitor actually used.
  const response = new NextResponse(null, { status: 303, headers: { Location: '/' } })
  response.cookies.delete(SESSION_COOKIE)
  return response
}
