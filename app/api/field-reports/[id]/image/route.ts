import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { isOfficer } from '@/lib/services/officer'
import { districtScope } from '@/lib/services/field'
import { readImage, sniffImage } from '@/lib/services/images'

export const GET = authed<{ params: Promise<{ id: string }> }>(async (session, _request, { params }) => {
  const id = (await params).id
  const own = { userId: session.userId }
  const report = await db.fieldReport.findFirst({ where: isOfficer(session.role) ? { id, OR: [own, await districtScope(session)] } : { id, ...own } })
  if (!report?.imagePath) return fail('not_found', 404)
  const bytes = await readImage(report.imagePath).catch(() => null)
  if (!bytes) return fail('not_found', 404)
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': sniffImage(bytes)?.mime ?? 'application/octet-stream', 'Cache-Control': 'private, max-age=3600' },
  })
})
