import { describe, expect, it } from 'vitest'
import { handle, type McpTool } from '../server'

const tools: Record<string, McpTool> = { echo: { description: 'd', inputSchema: { type: 'object' }, run: async (a) => ((a as { no?: boolean }).no ? null : { got: a }) } }
const call = (method: string, params?: Record<string, unknown>, id: number | undefined = 1) => handle({ jsonrpc: '2.0', id, method, params }, tools)

describe('MCP server', () => {
  it('initialises, keeping a protocol version it knows', async () => {
    expect(await call('initialize', { protocolVersion: '2025-03-26' })).toMatchObject({ id: 1, result: { protocolVersion: '2025-03-26', capabilities: { tools: {} } } })
    expect(await call('initialize', { protocolVersion: '1999-01-01' })).toMatchObject({ result: { protocolVersion: '2025-06-18' } })
  })
  it('lists and calls tools, and says nothing to a notification', async () => {
    expect(await call('tools/list')).toMatchObject({ result: { tools: [{ name: 'echo', annotations: { readOnlyHint: true } }] } })
    expect(await call('tools/call', { name: 'echo', arguments: { a: 1 } })).toMatchObject({ result: { content: [{ type: 'text', text: '{"got":{"a":1}}' }] } })
    expect(await call('tools/call', { name: 'echo', arguments: { no: true } })).toMatchObject({ result: { isError: true } })
    expect(await handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, tools)).toBeNull()
  })
  it('refuses unknown tools, methods and shapes', async () => {
    expect(await call('tools/call', { name: 'toString' })).toMatchObject({ error: { code: -32602 } })
    expect(await call('delete/all')).toMatchObject({ error: { code: -32601 } })
    expect(await handle([{ jsonrpc: '2.0' }], tools)).toMatchObject({ error: { code: -32600 } })
  })
})
