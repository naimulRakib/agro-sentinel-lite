import { NextResponse } from 'next/server'
import { handle } from '@/lib/mcp/server'
import { partnerTools } from '@/lib/mcp/tools'
import { allow } from '@/lib/rateLimit'
import { buyerFromKey } from '@/lib/services/partners'

const MAX_BODY = 20_000

/** MCP over HTTP for partners' own AI tools. Same keys and licence as the partner feed, read-only. */
export async function POST(request: Request) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? null
  const buyer = await buyerFromKey(request.headers.get('x-api-key') ?? bearer)
  if (!buyer) return NextResponse.json({ error: 'unauthorised' }, { status: 401 })
  if (!allow(`mcp:${buyer.id}`, 120, 3_600_000)) return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  const text = await request.text()
  if (text.length > MAX_BODY) return NextResponse.json({ error: 'too_large' }, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 })
  }
  const answer = await handle(body, partnerTools(buyer))
  return answer ? NextResponse.json(answer, { headers: { 'Cache-Control': 'no-store' } }) : new Response(null, { status: 202 })
}
