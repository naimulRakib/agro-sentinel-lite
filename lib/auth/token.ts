import { jwtVerify, SignJWT } from 'jose'

// Kept free of server-only imports so proxy.ts can use it too.
export const SESSION_COOKIE = 'as_session'
export const SESSION_SECONDS = 60 * 60 * 24 * 7

export interface Session {
  userId: string
  role: string
  name: string
}

function key() {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) throw new Error('AUTH_SECRET must be set (at least 32 characters). See .env.example.')
  return new TextEncoder().encode(secret)
}

export function signSession(session: Session): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(key())
}

export async function readSession(token: string | undefined): Promise<Session | null> {
  if (!token) return null
  const secret = key() // a missing secret is a setup error, not a signed-out user
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] })
    const { userId, role, name } = payload
    if (typeof userId !== 'string' || typeof role !== 'string' || typeof name !== 'string') return null
    return { userId, role, name }
  } catch {
    return null
  }
}
