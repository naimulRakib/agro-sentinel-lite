/** In-memory fixed window. Enough for one server process; use a shared store if scaled out. */
const hits = new Map<string, { count: number; resetAt: number }>()

export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
  const entry = hits.get(key)
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  return ++entry.count <= limit
}
