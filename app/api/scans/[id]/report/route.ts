import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { buildReport, publishReport } from '@/lib/services/report'

export const GET = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { farm: true } })
  if (!scan?.trace) return fail('not_found', 404)

  const { hash, image, verifyUrl } = await publishReport(scan, request.headers)
  const pdf = await buildReport(scan, hash, image, verifyUrl)
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="agrosentinel-${scan.id}.pdf"`, 'Cache-Control': 'no-store' },
  })
})
