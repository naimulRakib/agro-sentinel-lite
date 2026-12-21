import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { openApiSpec } from '../openapi'

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

/** Every route.ts under app/api, as the OpenAPI path and the methods it exports. */
function routes(dir = 'app/api'): [string, string[]][] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return routes(full)
    if (name !== 'route.ts') return []
    const source = readFileSync(full, 'utf8')
    const methods = METHODS.filter((m) => new RegExp(`export (async )?(function|const) ${m}\\b`).test(source)).map((m) => m.toLowerCase())
    return [[`/${dir.replace(/^app\//, '').replace(/\[(\w+)\]/g, '{$1}')}`, methods] as [string, string[]]]
  })
}

describe('OpenAPI document', () => {
  const spec = openApiSpec() as { openapi: string; paths: Record<string, Record<string, unknown>> }

  it('documents every API route and every method it exports', () => {
    const found = routes()
    expect(found.length).toBeGreaterThan(25)
    for (const [path, methods] of found) {
      expect(spec.paths[path], path).toBeDefined()
      expect(Object.keys(spec.paths[path]).sort(), path).toEqual(methods.sort())
    }
    expect(Object.keys(spec.paths).sort()).toEqual(found.map(([p]) => p).sort())
  })

  it('points every $ref at something that exists', () => {
    const text = JSON.stringify(spec)
    const refs = [...text.matchAll(/"\$ref":"#\/components\/(\w+)\/(\w+)"/g)]
    expect(refs.length).toBeGreaterThan(10)
    const components = (spec as unknown as { components: Record<string, Record<string, unknown>> }).components
    for (const [, kind, name] of refs) expect(components[kind]?.[name], `${kind}/${name}`).toBeDefined()
  })

  it('takes request bodies from the validation schemas the routes use', () => {
    const farms = spec.paths['/api/farms'].post as { requestBody: { content: { 'application/json': { schema: { properties: Record<string, { minimum?: number }> } } } } }
    expect(farms.requestBody.content['application/json'].schema.properties.lat.minimum).toBe(20.5)
  })
})
