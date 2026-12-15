import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { farmUpdateSchema } from '@/lib/services/farmSchema'
import { deleteImage } from '@/lib/services/images'

type Context = { params: Promise<{ id: string }> }

export const PATCH = authed<Context>(async (session, request, { params }) => {
  const parsed = farmUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('invalid', 400)
  const { soilPh, ...data } = parsed.data
  const { count } = await db.farm.updateMany({
    where: { id: (await params).id, userId: session.userId },
    data: { ...data, soilPh: soilPh ?? null }, // an emptied field means "not tested"
  })
  return count ? NextResponse.json({ ok: true }) : fail('not_found', 404)
})

export const DELETE = authed<Context>(async (session, _request, { params }) => {
  const farm = await db.farm.findFirst({ where: { id: (await params).id, userId: session.userId }, include: { scans: true } })
  if (!farm) return fail('not_found', 404)
  await db.farm.delete({ where: { id: farm.id } })
  await Promise.all(farm.scans.map((s) => s.imagePath && deleteImage(s.imagePath)))
  return NextResponse.json({ ok: true })
})
