/**
 * End-to-end check of sign-in, access control and the scan flow against the built app.
 * Uses its own throwaway database and upload folder, and calls no AI service.
 *
 *   npm run build && npm run smoke
 */
import { execSync, spawn } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import assert from 'node:assert/strict'

const PORT = 3999
const BASE = `http://localhost:${PORT}`
const env = {
  ...process.env,
  DATABASE_URL: 'file:./smoke.db',
  UPLOAD_DIR: 'uploads-smoke',
  AUTH_SECRET: 'smoke-test-secret-smoke-test-secret',
  GEMINI_API_KEY: '', // never call out from a test
}
const cleanUp = () => {
  rmSync('prisma/smoke.db', { force: true })
  rmSync('uploads-smoke', { recursive: true, force: true })
}

cleanUp()
execSync('npx prisma db push --skip-generate && npx tsx prisma/seed.ts', { env, stdio: 'ignore' })
const server = spawn('node_modules/.bin/next', ['start', '-p', String(PORT)], { env, stdio: 'ignore' })

async function call(path, { user, json, ...init } = {}) {
  const headers = { ...(user && { cookie: user }), ...(json && { 'content-type': 'application/json' }) }
  const response = await fetch(BASE + path, { redirect: 'manual', ...init, headers, ...(json && { method: init.method ?? 'POST', body: JSON.stringify(json) }) })
  return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0], response }
}

let passed = 0
async function check(name, expected, path, options) {
  const result = await call(path, options)
  assert.equal(result.status, expected, `${name}: expected ${expected}, got ${result.status}`)
  passed++
  return result
}

try {
  for (let i = 0; ; i++) {
    if (await fetch(`${BASE}/login`).then((r) => r.ok, () => false)) break
    assert.ok(i < 60, 'server did not start (did you run npm run build?)')
    await new Promise((r) => setTimeout(r, 500))
  }
  const password = '12345678'
  await check('signed-out dashboard redirects', 307, '/dashboard')
  await check('wrong password', 401, '/api/auth/login', { json: { email: 'farmer1@gmail.com', password: 'wrong' } })
  const farmer = (await check('farmer login', 200, '/api/auth/login', { json: { email: 'farmer1@gmail.com', password } })).cookie
  const dealer = (await check('dealer login', 200, '/api/auth/login', { json: { email: 'dealer1@gmail.com', password } })).cookie
  const other = (await check('signup', 201, '/api/auth/signup', { json: { email: 'other@example.com', password, name: 'Other', role: 'admin' } })).cookie
  await check('signup cannot grant a role', 307, '/dealer', { user: other })

  const [farm] = await (await check('list farms', 200, '/api/farms', { user: farmer })).response.json()
  const form = (file, farmId = farm.id) => {
    const body = new FormData()
    body.set('farmId', farmId)
    body.set('image', new Blob([readFileSync(file)]), 'leaf.jpg')
    return { method: 'POST', body }
  }
  await check('signed-out scan', 401, '/api/scans', form('public/demo_abiotic_leaf.jpg'))
  await check("scan on someone else's plot", 404, '/api/scans', { user: other, ...form('public/demo_abiotic_leaf.jpg') })
  await check('non-image upload', 415, '/api/scans', { user: farmer, ...form('package.json') })
  const { id } = await (await check('scan', 201, '/api/scans', { user: farmer, ...form('public/demo_abiotic_leaf.jpg') })).response.json()

  await check('own result', 200, `/scan/${id}`, { user: farmer })
  for (const path of [`/scan/${id}`, `/api/scans/${id}/image`, `/api/scans/${id}/report`]) {
    await check(`other user blocked from ${path}`, 404, path, { user: other })
  }
  assert.ok((await (await check('area alerts card', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('Nearby this week'))
  assert.ok((await (await check('history card', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('Scan history for this plot'))
  await check('officer note', 200, `/farm/${farm.id}/note`, { user: farmer })
  await check("someone else's officer note", 404, `/farm/${farm.id}/note`, { user: other })
  await check('own photo', 200, `/api/scans/${id}/image`, { user: farmer })
  const pdf = await (await check('report', 200, `/api/scans/${id}/report`, { user: farmer })).response.arrayBuffer()
  assert.equal(Buffer.from(pdf).subarray(0, 5).toString(), '%PDF-')

  await check('survey', 200, '/api/surveys', { user: farmer, json: { farmId: farm.id, smokeSeen: true } })
  await check("spray on someone else's plot", 404, '/api/sprays', { user: other, json: { farmId: farm.id } })
  await check('spray record', 201, '/api/sprays', { user: farmer, json: { farmId: farm.id } })
  await check('signed-out assistant', 401, '/api/agent', { json: { farmId: farm.id, question: 'weather?' } })
  await check("assistant on someone else's plot", 404, '/api/agent', { user: other, json: { farmId: farm.id, question: 'weather?' } })
  await check('assistant without a key falls back', 200, '/api/agent', { user: farmer, json: { farmId: farm.id, question: 'weather?' } })
  const lab = { farmId: farm.id, takenOn: '2026-12-01', arsenic: 0.2 }
  await check('lab result needs a value', 400, '/api/lab-results', { user: farmer, json: { farmId: farm.id, takenOn: '2026-12-01' } })
  await check("lab result on someone else's plot", 404, '/api/lab-results', { user: other, json: lab })
  await check('lab result', 201, '/api/lab-results', { user: farmer, json: lab })
  await check('health', 200, '/api/health')
  await check('signed-out export', 401, '/api/account/export')
  await check('signed-out account page redirects', 307, '/account')
  await check('account page', 200, '/account', { user: farmer })
  const mine = await (await check('export', 200, '/api/account/export', { user: farmer })).response.text()
  assert.ok(!mine.includes('passwordHash') && !mine.includes('imagePath'), 'export leaks internal fields')
  assert.ok(mine.includes('"labResults"') && mine.includes('farmer1@gmail.com'))
  await check('officer finding', 200, `/api/scans/${id}/outcome`, { user: farmer, json: { cause: 'abiotic' } })
  await check('farmer cannot export area data', 403, '/api/dealer/export', { user: farmer })
  await check('dealer export', 200, '/api/dealer/export', { user: dealer })
  assert.ok((await (await check('dealer dashboard', 200, '/dealer', { user: dealer })).response.text()).includes('By district'))
  await check("delete someone else's scan", 404, `/api/scans/${id}`, { user: other, method: 'DELETE' })
  await check('delete own scan', 200, `/api/scans/${id}`, { user: farmer, method: 'DELETE' })
  await check('deleted photo is gone', 404, `/api/scans/${id}/image`, { user: farmer })
  const patch = (user) => ({ user, method: 'PATCH', headers: { 'content-type': 'application/json', cookie: user }, body: JSON.stringify({ name: 'Renamed', irrigationSource: 'rain', soilPh: '' }) })
  const edit = async (user) => (await fetch(`${BASE}/api/farms/${farm.id}`, patch(user))).status
  assert.equal(await edit(other), 404)
  assert.equal(await edit(farmer), 200)
  passed += 2
  await check("delete someone else's plot", 404, `/api/farms/${farm.id}`, { user: other, method: 'DELETE' })
  await check('delete own plot', 200, `/api/farms/${farm.id}`, { user: farmer, method: 'DELETE' })
  const gone = (await check('signup for deletion', 201, '/api/auth/signup', { json: { email: 'gone@example.com', password, name: 'Gone' } })).cookie
  await check('delete account without a password', 400, '/api/account', { user: gone, method: 'DELETE', json: {} })
  const del = (pw) => call('/api/account', { user: gone, method: 'DELETE', json: { password: pw } })
  assert.equal((await del('wrong-password')).status, 401)
  assert.equal((await del(password)).status, 200)
  await check('old cookie of a deleted account', 401, '/api/account/export', { user: gone })
  await check('deleted account cannot sign in', 401, '/api/auth/login', { json: { email: 'gone@example.com', password } })
  passed += 2
  for (const path of ['/', '/demo', '/try', '/evaluate', '/manifest.webmanifest']) await check(`public ${path}`, 200, path)
  console.log(`smoke: ${passed} checks passed`)
} finally {
  server.kill()
  cleanUp()
}
