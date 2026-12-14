import { beforeAll, describe, expect, it } from 'vitest'
import { readSession, signSession } from '../token'
import { signupSchema } from '../validation'

beforeAll(() => {
  process.env.AUTH_SECRET = 'test-secret-test-secret-test-secret'
})

describe('session token', () => {
  it('round-trips and rejects tampering', async () => {
    const token = await signSession({ userId: 'u1', role: 'farmer', name: 'A' })
    expect(await readSession(token)).toEqual({ userId: 'u1', role: 'farmer', name: 'A' })
    expect(await readSession(token.slice(0, -4) + 'AAAA')).toBeNull()
    expect(await readSession(undefined)).toBeNull()
  })
})

describe('signup validation', () => {
  const base = { email: ' New@Example.com ', password: 'longenough', name: 'Rahim' }

  it('normalises the email and never accepts a role', () => {
    const data = signupSchema.parse({ ...base, role: 'admin' })
    expect(data.email).toBe('new@example.com')
    expect(data).not.toHaveProperty('role')
  })

  it('rejects short and over-long passwords', () => {
    expect(signupSchema.safeParse({ ...base, password: 'short' }).success).toBe(false)
    expect(signupSchema.safeParse({ ...base, password: 'অ'.repeat(30) }).success).toBe(false)
  })
})
