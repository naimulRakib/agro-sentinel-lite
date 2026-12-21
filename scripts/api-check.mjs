/**
 * Contract check of every documented API call against the running app.
 *
 * For each of the operations in the OpenAPI spec (read from the server's own GET /api/openapi):
 *   - calls it as the right role with a valid request, expecting its documented success status;
 *   - checks that status is one the spec lists, the content type matches the spec, and a JSON
 *     body matches the documented schema;
 *   - for every signed-in or partner call, checks that a request without credentials gets 401;
 * then fails if any documented operation was not exercised.
 *
 * Uses its own throwaway database and upload folder, and calls no AI service.
 *
 *   npm run build && npm run api-check
 */
import { execSync, spawn } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'

const PORT = 3996
const BASE = `http://localhost:${PORT}`
const env = {
  ...process.env,
  DATABASE_URL: 'file:./apicheck.db',
  UPLOAD_DIR: 'uploads-apicheck',
  AUTH_SECRET: 'api-check-secret-api-check-secret',
  GEMINI_API_KEY: '', // never call out from a check
}
const cleanUp = () => {
  rmSync('prisma/apicheck.db', { force: true })
  rmSync('prisma/apicheck.db-journal', { force: true })
  rmSync('uploads-apicheck', { recursive: true, force: true })
}

let spec
const results = [] // { op, label, status, ok, problems }
const exercised = new Set() // "METHOD /path" with a documented success
const deniedChecked = new Set() // "METHOD /path" checked without credentials

// ---- a small JSON Schema check for the keywords the spec uses ----
const deref = (s) => (s?.$ref ? deref(s.$ref.split('/').slice(1).reduce((o, k) => o[k], spec)) : s)
const isType = (t, v) =>
  t === 'null' ? v === null
    : t === 'array' ? Array.isArray(v)
      : t === 'object' ? v !== null && typeof v === 'object' && !Array.isArray(v)
        : t === 'integer' ? Number.isInteger(v)
          : typeof v === t
function validate(schema, value, at = 'body', problems = []) {
  schema = deref(schema)
  if (!schema) return problems
  if (schema.anyOf || schema.oneOf) {
    const options = schema.anyOf ?? schema.oneOf
    if (!options.some((s) => validate(s, value, at).length === 0)) problems.push(`${at}: matches none of the allowed shapes`)
    return problems
  }
  if (schema.type && ![].concat(schema.type).some((t) => isType(t, value))) {
    problems.push(`${at}: expected ${[].concat(schema.type).join(' or ')}, got ${value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value}`)
    return problems
  }
  if (schema.const !== undefined && value !== schema.const) problems.push(`${at}: expected ${JSON.stringify(schema.const)}`)
  if (schema.enum && !schema.enum.includes(value)) problems.push(`${at}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`)
  if (typeof value === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) problems.push(`${at}: does not match ${schema.pattern}`)
  if (isType('object', value)) {
    for (const key of schema.required ?? []) if (!(key in value)) problems.push(`${at}.${key}: missing`)
    for (const [key, sub] of Object.entries(schema.properties ?? {})) if (key in value) validate(sub, value[key], `${at}.${key}`, problems)
  }
  if (Array.isArray(value) && schema.items) value.forEach((item, i) => validate(schema.items, item, `${at}[${i}]`, problems))
  return problems
}

// ---- calling and checking ----
function form(fields, file) {
  const body = new FormData()
  for (const [k, v] of Object.entries(fields)) body.set(k, v)
  if (file) body.set('image', new Blob([readFileSync(file)], { type: 'image/jpeg' }), 'leaf.jpg')
  return body
}

/**
 * Calls one documented operation and checks the answer against the spec.
 * `template` is the spec path (e.g. /api/farms/{id}); `params` fills it; `expect` is the status wanted.
 */
async function hit(label, method, template, { params = {}, query = '', user, key, bearer, json, body, expect }) {
  const op = `${method} ${template}`
  const path = template.replace(/\{(\w+)\}/g, (_, name) => encodeURIComponent(params[name])) + query
  const headers = {
    ...(user && { cookie: user }),
    ...(key && { 'x-api-key': key }),
    ...(bearer && { authorization: `Bearer ${bearer}` }),
    ...(json && { 'content-type': 'application/json' }),
  }
  const response = await fetch(BASE + path, { method, headers, redirect: 'manual', body: json ? JSON.stringify(json) : body })
  const problems = []
  const documented = spec.paths[template]?.[method.toLowerCase()]
  if (!documented) problems.push(`${op} is not in the spec`)
  if (response.status !== expect) problems.push(`expected ${expect}, got ${response.status}`)
  const doc = documented?.responses?.[String(response.status)]
  if (documented && !doc) problems.push(`status ${response.status} is not documented`)
  const type = (response.headers.get('content-type') ?? '').split(';')[0].trim()
  let data
  const text = Buffer.from(await response.arrayBuffer())
  if (type === 'application/json') {
    try { data = JSON.parse(text.toString('utf8')) } catch { problems.push('body is not valid JSON') }
  }
  const content = deref(doc)?.content
  if (content) {
    const match = Object.keys(content).find((t) => t === type || (t.endsWith('/*') && type.startsWith(t.slice(0, -1))))
    if (!match) problems.push(`content type ${type || '(none)'} is not documented (${Object.keys(content).join(', ')})`)
    else if (type === 'application/json' && data !== undefined) validate(content[match].schema, data, 'body', problems)
    if (match === 'application/pdf' && text.subarray(0, 5).toString() !== '%PDF-') problems.push('not a PDF')
  }
  const ok = problems.length === 0
  if (ok && (/^2/.test(String(expect)) || expect === 303)) exercised.add(op)
  if (ok && expect === 401 && !user && !key && !bearer && documented?.security?.length) deniedChecked.add(op)
  results.push({ op, label, status: response.status, ok, problems })
  return { status: response.status, data, text: text.toString('utf8'), cookie: response.headers.get('set-cookie')?.split(';')[0] }
}

/** Every item of every array called `name`, anywhere in the value. */
function collect(value, name, out = []) {
  if (!value || typeof value !== 'object') return out
  if (Array.isArray(value[name])) out.push(...value[name])
  for (const v of Object.values(value)) collect(v, name, out)
  return out
}

cleanUp()
execSync('npx prisma db push --skip-generate && npx tsx prisma/seed.ts', { env, stdio: 'ignore' })
const server = spawn('node_modules/.bin/next', ['start', '-p', String(PORT)], { env, stdio: 'ignore' })
let failed = false
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false)) break
    if (i > 60) throw new Error('server did not start (did you run npm run build?)')
    await new Promise((r) => setTimeout(r, 500))
  }
  spec = await (await fetch(`${BASE}/api/openapi`)).json()
  const password = '12345678'

  // System
  await hit('health check', 'GET', '/api/health', { expect: 200 })
  await hit('the spec itself', 'GET', '/api/openapi', { expect: 200 })

  // Auth
  await hit('sign-up with a bad email', 'POST', '/api/auth/signup', { json: { email: 'nope', password, name: 'X' }, expect: 400 })
  const fresh = (await hit('sign up a new farmer', 'POST', '/api/auth/signup', { json: { email: 'api.check@example.com', password, name: 'API Check' }, expect: 201 })).cookie
  await hit('wrong password', 'POST', '/api/auth/login', { json: { email: 'farmer1@gmail.com', password: 'wrong-password' }, expect: 401 })
  const login = async (who) => (await hit(`log in as ${who}`, 'POST', '/api/auth/login', { json: { email: `${who}@gmail.com`, password }, expect: 200 })).cookie
  const farmer = await login('farmer1')
  const dealer = await login('dealer1')
  const officer = await login('officer1')
  const worker = await login('field1')
  const admin = await login('admin1')

  // Plots
  const farms = (await hit('list my plots', 'GET', '/api/farms', { user: farmer, expect: 200 })).data
  const gazipur = farms.find((f) => f.district === 'Gazipur') ?? farms[0]
  const example = spec.paths['/api/farms'].post.requestBody.content['application/json'].example
  await hit('add a plot with bad input', 'POST', '/api/farms', { user: farmer, json: { ...example, lat: 99 }, expect: 400 })
  const plot = (await hit('add a plot', 'POST', '/api/farms', { user: farmer, json: example, expect: 201 })).data
  await hit('edit the plot', 'PATCH', '/api/farms/{id}', { params: { id: plot.id }, user: farmer, json: { name: 'API check plot', irrigationSource: 'rain' }, expect: 200 })
  await hit("edit someone else's plot", 'PATCH', '/api/farms/{id}', { params: { id: plot.id }, user: fresh, json: { name: 'Nope', irrigationSource: 'rain' }, expect: 404 })

  // Scans
  const scan = (await hit('scan a leaf (shared with officers)', 'POST', '/api/scans', { user: farmer, body: form({ farmId: gazipur.id, consentShare: 'on' }, 'public/demo_abiotic_leaf.jpg'), expect: 201 })).data
  await hit('scan a file that is not an image', 'POST', '/api/scans', { user: farmer, body: form({ farmId: gazipur.id }, 'package.json'), expect: 415 })
  await hit('scan photo', 'GET', '/api/scans/{id}/image', { params: { id: scan.id }, user: farmer, expect: 200 })
  await hit('evidence report PDF', 'GET', '/api/scans/{id}/report', { params: { id: scan.id }, user: farmer, expect: 200 })
  await hit("someone else's scan photo", 'GET', '/api/scans/{id}/image', { params: { id: scan.id }, user: fresh, expect: 404 })
  await hit('record what was found', 'POST', '/api/scans/{id}/outcome', { params: { id: scan.id }, user: farmer, json: { cause: 'abiotic' }, expect: 200 })
  await hit('farmer cannot label', 'POST', '/api/scans/{id}/verify', { params: { id: scan.id }, user: farmer, json: { cause: 'biotic', method: 'field_visual' }, expect: 403 })
  const label = (await hit('officer labels blind', 'POST', '/api/scans/{id}/verify', { params: { id: scan.id }, user: officer, json: { cause: 'abiotic', method: 'lab_test' }, expect: 200 })).data
  if (!label?.app) results.push({ op: 'POST /api/scans/{id}/verify', label: 'verdict revealed after the label', status: 200, ok: false, problems: ['no app verdict in the answer'] })

  // Farm records
  await hit('weekly survey', 'POST', '/api/surveys', { user: farmer, json: { farmId: gazipur.id, smokeSeen: true }, expect: 200 })
  await hit('survey with an unknown choice', 'POST', '/api/surveys', { user: farmer, json: { farmId: gazipur.id, arsenicTest: 'maybe' }, expect: 400 })
  await hit('record a spray', 'POST', '/api/sprays', { user: farmer, json: { farmId: gazipur.id }, expect: 201 })
  await hit('water report', 'POST', '/api/water-reports', { user: farmer, json: { farmId: gazipur.id, source: 'canal', fishKill: true }, expect: 201 })
  await hit('lab result', 'POST', '/api/lab-results', { user: farmer, json: { farmId: gazipur.id, takenOn: '2026-12-01', arsenic: 0.2 }, expect: 201 })
  const mine = (await hit('export my data', 'GET', '/api/account/export', { user: farmer, expect: 200 })).data
  const lab = collect(mine, 'labResults').find((l) => l.farmId === gazipur.id)
  await hit('delete the lab result', 'DELETE', '/api/lab-results/{id}', { params: { id: lab?.id ?? 'missing' }, user: farmer, expect: 200 })
  await hit('assistant (no AI key: falls back)', 'POST', '/api/agent', { user: farmer, json: { farmId: gazipur.id, question: 'Is it safe to spray tomorrow?' }, expect: 200 })

  // Officers and field staff
  await hit('farmer cannot file a field report', 'POST', '/api/field-reports', { user: farmer, body: form({ clientId: 'api-check-0', category: 'smoke_air', severity: '3', lat: String(gazipur.lat), lng: String(gazipur.lng) }), expect: 403 })
  const report = (await hit('field report with a photo', 'POST', '/api/field-reports', { user: worker, body: form({ clientId: 'api-check-1', category: 'smoke_air', severity: '3', note: 'API check', lat: String(gazipur.lat), lng: String(gazipur.lng) }, 'public/demo_abiotic_leaf.jpg'), expect: 201 })).data
  await hit('field report photo', 'GET', '/api/field-reports/{id}/image', { params: { id: report.id }, user: worker, expect: 200 })
  await hit('worker cannot approve', 'PATCH', '/api/field-reports/{id}', { params: { id: report.id }, user: worker, json: { status: 'verified' }, expect: 403 })
  await hit('officer approves', 'PATCH', '/api/field-reports/{id}', { params: { id: report.id }, user: officer, json: { status: 'verified' }, expect: 200 })
  await hit('officer downloads field reports CSV', 'GET', '/api/field-reports', { user: officer, expect: 200 })

  // Partners
  await hit('farmer cannot issue a key', 'POST', '/api/partner/keys', { user: farmer, json: { orgName: 'X Org', orgType: 'ngo' }, expect: 403 })
  const issued = (await hit('dealer issues a partner key', 'POST', '/api/partner/keys', { user: dealer, json: { orgName: 'API Check NGO', orgType: 'ngo', districts: ['Gazipur'] }, expect: 201 })).data
  await hit('partner feed (JSON)', 'GET', '/api/partner/feed', { key: issued.key, query: '?days=30', expect: 200 })
  await hit('partner feed (CSV)', 'GET', '/api/partner/feed', { key: issued.key, query: '?format=csv', expect: 200 })
  await hit('partner feed outside the licence', 'GET', '/api/partner/feed', { key: issued.key, query: '?district=Dhaka', expect: 403 })
  const rpc = { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }
  await hit('MCP tools (x-api-key)', 'POST', '/api/mcp', { key: issued.key, json: rpc, expect: 200 })
  await hit('MCP tools (Bearer)', 'POST', '/api/mcp', { bearer: issued.key, json: rpc, expect: 200 })
  await hit('dealer area export CSV', 'GET', '/api/dealer/export', { user: dealer, expect: 200 })
  await hit('farmer cannot export area data', 'GET', '/api/dealer/export', { user: farmer, expect: 403 })
  await hit('revoke the key', 'DELETE', '/api/partner/keys/{id}', { params: { id: issued.id }, user: dealer, expect: 200 })
  await hit('revoked key is refused', 'GET', '/api/partner/feed', { key: issued.key, expect: 401 })

  // Admin
  await hit('officer cannot list staff', 'GET', '/api/admin/team', { user: officer, expect: 403 })
  await hit('list staff', 'GET', '/api/admin/team', { user: admin, expect: 200 })
  const staff = { email: 'api.worker@example.com', name: 'API Worker', role: 'field', district: 'Gazipur', password }
  const created = (await hit('create a field worker', 'POST', '/api/admin/team', { user: admin, json: staff, expect: 201 })).data
  await hit('the same email twice', 'POST', '/api/admin/team', { user: admin, json: staff, expect: 409 })
  await hit('switch the worker off', 'PATCH', '/api/admin/team/{id}', { params: { id: created.id }, user: admin, json: { active: false }, expect: 200 })

  // Clean-up calls, which are documented operations too
  await hit('delete the scan', 'DELETE', '/api/scans/{id}', { params: { id: scan.id }, user: farmer, expect: 200 })
  await hit('delete the plot', 'DELETE', '/api/farms/{id}', { params: { id: plot.id }, user: farmer, expect: 200 })
  await hit('delete account needs the password', 'DELETE', '/api/account', { user: fresh, json: {}, expect: 400 })
  await hit('delete my account', 'DELETE', '/api/account', { user: fresh, json: { password }, expect: 200 })
  await hit('log out', 'POST', '/api/auth/logout', { user: farmer, expect: 303 })

  // Every signed-in or partner call refuses a request without credentials.
  const unknown = 'does-not-exist'
  for (const [template, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      if (!op.security?.length) continue
      const needsBody = ['post', 'patch', 'delete'].includes(method) && op.requestBody
      const isForm = needsBody && op.requestBody.content['multipart/form-data']
      await hit('signed out', method.toUpperCase(), template, {
        params: { id: unknown },
        ...(needsBody && (isForm ? { body: form({}) } : { json: {} })),
        expect: 401,
      })
    }
  }

  // Report
  const operations = Object.entries(spec.paths).flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${p}`))
  const secured = Object.entries(spec.paths).flatMap(([p, ops]) => Object.entries(ops).filter(([, op]) => op.security?.length).map(([m]) => `${m.toUpperCase()} ${p}`))
  const width = Math.max(...results.map((r) => r.op.length))
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${String(r.status).padEnd(3)}  ${r.op.padEnd(width)}  ${r.label}${r.ok ? '' : `\n        ${r.problems.join('\n        ')}`}`)
  const missing = operations.filter((o) => !exercised.has(o))
  const unguarded = secured.filter((o) => !deniedChecked.has(o))
  for (const o of missing) console.log(`MISS  ${o}  no successful call was checked`)
  for (const o of unguarded) console.log(`MISS  ${o}  signed-out refusal not confirmed`)
  const failures = results.filter((r) => !r.ok).length
  console.log(`\napi-check: ${results.length - failures}/${results.length} calls as documented; ${exercised.size}/${operations.length} operations succeeded; ${deniedChecked.size}/${secured.length} protected operations refuse a signed-out call`)
  failed = failures > 0 || missing.length > 0 || unguarded.length > 0
} catch (error) {
  console.error(error)
  failed = true
} finally {
  server.kill()
  cleanUp()
}
process.exit(failed ? 1 : 0)
