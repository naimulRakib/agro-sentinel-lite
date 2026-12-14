import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { readImage, sniffImage } from '@/lib/services/images'

export const GET = authed<{ params: Promise<{ id: string }> }>(async (session, _request, { params }) => {
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId } })
  if (!scan?.imagePath) return fail('not_found', 404)
  const bytes = await readImage(scan.imagePath).catch(() => null)
  if (!bytes) return fail('not_found', 404)
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': sniffImage(bytes)?.mime ?? 'application/octet-stream', 'Cache-Control': 'private, max-age=3600' },
  })
})
