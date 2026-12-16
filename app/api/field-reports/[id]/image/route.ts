import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { isOfficer } from '@/lib/services/officer'
import { districtScope } from '@/lib/services/field'
import { readImage, sniffImage } from '@/lib/services/images'

export const GET = authed<{ params: Promise<{ id: string }> }>(async (session, _request, { params }) => {
  const id = (await params).id
  // Not one OR query: an admin's empty district filter would match nothing inside OR.
  let report = await db.fieldReport.findFirst({ where: { id, userId: session.userId } })
  if (!report && isOfficer(session.role)) report = await db.fieldReport.findFirst({ where: { id, ...(await districtScope(session)) } })
  if (!report?.imagePath) return fail('not_found', 404)
  const bytes = await readImage(report.imagePath).catch(() => null)
  if (!bytes) return fail('not_found', 404)
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': sniffImage(bytes)?.mime ?? 'application/octet-stream', 'Cache-Control': 'private, max-age=3600' },
  })
})
