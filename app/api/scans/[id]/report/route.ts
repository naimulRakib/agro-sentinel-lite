import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { buildReport, reportHash } from '@/lib/services/report'

export const GET = authed<{ params: Promise<{ id: string }> }>(async (session, request, { params }) => {
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { farm: true } })
  if (!scan?.trace) return fail('not_found', 404)

  const { hash, image } = await reportHash(scan)
  await db.report.upsert({ where: { sha256: hash }, update: {}, create: { scanId: scan.id, sha256: hash } })
  // APP_URL for deployments; otherwise the address the visitor used, so a phone on the same network works.
  const base = process.env.APP_URL || `${request.headers.get('x-forwarded-proto') ?? 'http'}://${request.headers.get('host')}`
  const pdf = await buildReport(scan, hash, image, `${base}/verify/${hash}`)
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="agrosentinel-${scan.id}.pdf"`, 'Cache-Control': 'no-store' },
  })
})
