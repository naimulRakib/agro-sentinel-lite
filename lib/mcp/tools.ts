import 'server-only'
import { z } from 'zod'
import { search } from '../rag/search'
import { pullFeed } from '../services/partners'
import type { McpTool } from './server'

const areaArgs = z.object({ district: z.string().max(40).optional(), days: z.coerce.number().int().min(1).max(90).default(30) })
const searchArgs = z.object({ query: z.string().trim().min(2).max(200) })

export function partnerTools(buyer: { id: string; orgType: string; districts: unknown }): Record<string, McpTool> {
  return {
    get_area_reports: {
      description: 'Anonymised crop-damage screening rows for your licensed districts, shaped for your organisation type. No names, contacts or coordinates.',
      inputSchema: { type: 'object', properties: { district: { type: 'string' }, days: { type: 'integer', minimum: 1, maximum: 90, default: 30 } } },
      run: async (args) => {
        const a = areaArgs.safeParse(args)
        if (!a.success) return null
        const rows = await pullFeed(buyer, { district: a.data.district ?? null, days: a.data.days, format: 'json' })
        return rows && { days: a.data.days, rows }
      },
    },
    search_guidance: {
      description: 'Search cited research summaries on smoke, brick kilns, heavy metals, arsenic, water and soil testing in Bangladesh.',
      inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
      run: async (args) => {
        const a = searchArgs.safeParse(args)
        return a.success ? search(a.data.query).map(({ title, text, source, url }) => ({ title, text, source, url })) : null
      },
    },
  }
}
