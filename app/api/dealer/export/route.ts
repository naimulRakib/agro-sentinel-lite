import { authed, fail } from '@/lib/auth/api'
import { dealerOverview } from '@/lib/services/dealer'

export const GET = authed(async (session) => {
  if (session.role !== 'dealer' && session.role !== 'admin') return fail('forbidden', 403)
  const { points } = await dealerOverview()
  const rows = points.map((p) => [p.at.toISOString(), p.district, p.lat, p.lng, p.cause, p.sprayBlocked, p.demo].join(','))
  return new Response(['time,district,lat,lng,cause,spray_blocked,demo_data', ...rows].join('\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="scans-30d.csv"', 'Cache-Control': 'no-store' },
  })
})
