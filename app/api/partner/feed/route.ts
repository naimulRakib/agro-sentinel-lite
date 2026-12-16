import { NextResponse } from 'next/server'
import { FEED_FIELDS, toCsv, type BuyerType } from '@/lib/engine/feed'
import { buyerFromKey, pullFeed } from '@/lib/services/partners'

/** Partner feed. The key goes in the x-api-key header, never the URL, so it stays out of logs. */
export async function GET(request: Request) {
  const buyer = await buyerFromKey(request.headers.get('x-api-key'))
  if (!buyer) return NextResponse.json({ error: 'unauthorised' }, { status: 401 })
  const url = new URL(request.url)
  const format = url.searchParams.get('format') === 'csv' ? 'csv' : 'json'
  const days = Math.min(90, Math.max(1, Number(url.searchParams.get('days')) || 30))
  const district = url.searchParams.get('district')
  const rows = await pullFeed(buyer, { district, days, format })
  if (!rows) return NextResponse.json({ error: 'district_not_licensed' }, { status: 403 })
  const type = buyer.orgType as BuyerType
  if (format === 'csv') {
    return new Response(toCsv(type, rows), {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="agrosentinel-${type}-${days}d.csv"`, 'Cache-Control': 'no-store' },
    })
  }
  return NextResponse.json(
    {
      buyer_type: type,
      purpose: FEED_FIELDS[type].purpose,
      days,
      note: 'Consented scans only. Rows with demo_data true are synthetic demo records, not real farms. Scores are indicators, not measurements.',
      rows,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
