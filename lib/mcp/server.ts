/**
 * A small Model Context Protocol server over HTTP (JSON replies, no streaming): read-only tools only.
 * The data tool goes through the same licensed, anonymised feed as /api/partner/feed.
 */
import { z } from 'zod'

export const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05']

export interface McpTool {
  description: string
  inputSchema: Record<string, unknown>
  /** Arguments are untrusted: each tool validates its own, and returns null when they are refused. */
  run: (args: unknown) => Promise<unknown>
}

const message = z.object({ jsonrpc: z.literal('2.0'), id: z.union([z.string(), z.number()]).optional(), method: z.string(), params: z.record(z.string(), z.unknown()).optional() })

const reply = (id: string | number | null, result: unknown) => ({ jsonrpc: '2.0' as const, id, result })
const failure = (id: string | number | null, code: number, text: string) => ({ jsonrpc: '2.0' as const, id, error: { code, message: text } })

/** Returns the reply to send, or null for a notification. */
export async function handle(body: unknown, tools: Record<string, McpTool>) {
  const parsed = message.safeParse(body)
  if (!parsed.success) return failure(null, -32600, 'Invalid request')
  const { id, method, params = {} } = parsed.data
  if (id === undefined) return null

  if (method === 'initialize') {
    const asked = String(params.protocolVersion ?? '')
    return reply(id, {
      protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
      capabilities: { tools: {} },
      serverInfo: { name: 'agrosentinel', version: '1.0.0' },
      instructions: 'Read-only. Area reports are consented and anonymised; rows with demo_data true are synthetic. Scores are indicators, not measurements.',
    })
  }
  if (method === 'ping') return reply(id, {})
  if (method === 'tools/list') {
    return reply(id, { tools: Object.entries(tools).map(([name, t]) => ({ name, description: t.description, inputSchema: t.inputSchema, annotations: { readOnlyHint: true } })) })
  }
  if (method === 'tools/call') {
    const name = String(params.name ?? '')
    if (!Object.hasOwn(tools, name)) return failure(id, -32602, 'Unknown tool')
    const result = await tools[name].run(params.arguments ?? {})
    return result === null
      ? reply(id, { isError: true, content: [{ type: 'text', text: 'Refused: check the arguments and the districts your key is licensed for.' }] })
      : reply(id, { content: [{ type: 'text', text: JSON.stringify(result) }] })
  }
  return failure(id, -32601, 'Method not found')
}
