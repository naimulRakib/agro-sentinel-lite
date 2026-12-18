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

async function call(path, { user, json, headers: extra, ...init } = {}) {
  const headers = { ...extra, ...(user && { cookie: user }), ...(json && { 'content-type': 'application/json' }) }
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

  assert.ok(!(await (await check('own result', 200, `/scan/${id}`, { user: farmer })).response.text()).includes('confirmed here before'), 'no earlier finding yet')
  for (const path of [`/scan/${id}`, `/scan/${id}/complaint`, `/api/scans/${id}/image`, `/api/scans/${id}/report`]) {
    await check(`other user blocked from ${path}`, 404, path, { user: other })
  }
  assert.ok((await (await check('area alerts card', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('Nearby this week'))
  assert.ok((await (await check('history card', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('Scan history for this plot'))
  assert.ok(/Weather (updated|from) |Weather is unavailable right now/.test(await (await check('weather time shown', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()), 'dashboard says when the weather was fetched')
  await check('officer note', 200, `/farm/${farm.id}/note`, { user: farmer })
  await check("someone else's officer note", 404, `/farm/${farm.id}/note`, { user: other })
  // Officer role: sees only shared scans from their own district, and no one else can confirm.
  const officer = (await check('officer login', 200, '/api/auth/login', { json: { email: 'officer1@gmail.com', password } })).cookie
  const farms = await (await check('list farms again', 200, '/api/farms', { user: farmer })).response.json()
  const shared = new FormData()
  shared.set('farmId', farms.find((f) => f.district === 'Gazipur').id)
  shared.set('consentShare', 'on')
  shared.set('image', new Blob([readFileSync('public/demo_abiotic_leaf.jpg')]), 'leaf.jpg')
  const sharedId = (await (await check('shared scan in the officer district', 201, '/api/scans', { user: farmer, method: 'POST', body: shared })).response.json()).id
  await check('farmer cannot open the officer page', 307, '/officer', { user: farmer })
  const officerHtml = await (await check('officer page', 200, '/officer', { user: officer })).response.text()
  assert.ok(officerHtml.includes('Scans to confirm'))
  assert.ok(!/primaryCause|spraySuppressed|App said/.test(officerHtml), 'officer page leaks the verdict before labelling')
  await check('officer sees the shared photo', 200, `/api/scans/${sharedId}/image`, { user: officer })
  await check("officer cannot see a scan that was not shared", 404, `/api/scans/${id}/image`, { user: officer })
  await check('farmer cannot confirm', 403, `/api/scans/${sharedId}/verify`, { user: farmer, json: { cause: 'biotic', method: 'field_visual' } })
  await check('dealer cannot confirm', 403, `/api/scans/${sharedId}/verify`, { user: dealer, json: { cause: 'biotic', method: 'field_visual' } })
  await check('officer cannot confirm an unshared scan', 404, `/api/scans/${id}/verify`, { user: officer, json: { cause: 'biotic', method: 'field_visual' } })
  await check('officer confirm needs a valid cause', 400, `/api/scans/${sharedId}/verify`, { user: officer, json: { cause: 'x', method: 'field_visual' } })
  const label = await (await check('officer labels blind', 200, `/api/scans/${sharedId}/verify`, { user: officer, json: { cause: 'abiotic', method: 'lab_test' } })).response.json()
  assert.ok(label.app?.primaryCause, 'verdict revealed after the label')
  await check('a stored label is not overwritten', 404, `/api/scans/${sharedId}/verify`, { user: officer, json: { cause: 'healthy', method: 'field_visual' } })
  assert.ok((await (await check('farmer sees the confirmation', 200, `/scan/${sharedId}`, { user: farmer })).response.text()).includes('officer confirmed'))
  // Partner feeds: key issued by a dealer, consented scans only, nothing identifying, every pull logged.
  await check('farmer cannot issue a feed key', 403, '/api/partner/keys', { user: farmer, json: { orgName: 'X Org', orgType: 'insurer' } })
  const { key } = await (await check('dealer issues an insurer key', 201, '/api/partner/keys', { user: dealer, json: { orgName: 'Test Insurer', orgType: 'insurer', districts: ['Gazipur'] } })).response.json()
  await check('feed without a key', 401, '/api/partner/feed')
  await check('feed with a wrong key', 401, '/api/partner/feed', { headers: { 'x-api-key': 'as_wrong' } })
  await check('feed outside the licensed districts', 403, '/api/partner/feed?district=Dhaka', { headers: { 'x-api-key': key } })
  const feed = await (await check('insurer feed', 200, '/api/partner/feed', { headers: { 'x-api-key': key } })).response.json()
  assert.ok(feed.rows.length > 0 && feed.rows.every((r) => r.district === 'Gazipur' && /^P-[0-9a-f]{8}$/.test(r.plot)), 'feed rows are licensed and hashed')
  const feedText = JSON.stringify(feed)
  for (const leak of ['farmer1', 'Demo Farmer', 'lat', 'lng', farm.id, sharedId]) assert.ok(!feedText.includes(leak), `feed leaks ${leak}`)
  assert.ok(feed.rows.some((r) => r.officer_label === 'abiotic'), 'feed carries the blind officer label')
  assert.ok(feed.rows.every((r) => r.example_trigger_note === 'an example, not an insurance policy' && r.crop_loss_pct === null && /^not measured/.test(r.crop_loss_reason)), 'insurer rows carry the example label and unmeasured values as null with a reason')
  assert.ok((await (await check('data page shows the insurer example', 200, '/data')).response.text()).includes('This is an example, not an insurance policy.'))
  const csv = await (await check('insurer feed as CSV', 200, '/api/partner/feed?format=csv', { headers: { 'x-api-key': key } })).response.text()
  assert.ok(csv.startsWith('plot,district,week,cause'))
  assert.ok((await (await check('data page lists the pulls', 200, '/data', { user: dealer })).response.text()).includes('Test Insurer'))
  await check('public data page', 200, '/data')
  const rpc = (method, params, auth = { authorization: `Bearer ${key}` }) => ({ headers: auth, json: { jsonrpc: '2.0', id: 1, method, params } })
  await check('MCP without a key', 401, '/api/mcp', rpc('tools/list', {}, {}))
  const listed = await (await check('MCP lists tools', 200, '/api/mcp', rpc('tools/list'))).response.json()
  assert.deepEqual(listed.result.tools.map((t) => t.name), ['get_area_reports', 'search_guidance'])
  const area = await (await check('MCP area reports', 200, '/api/mcp', rpc('tools/call', { name: 'get_area_reports', arguments: {} }))).response.text()
  for (const leak of ['farmer1', 'Demo Farmer', farm.id]) assert.ok(!area.includes(leak), `MCP leaks ${leak}`)
  const outside = await (await check('MCP outside the licence', 200, '/api/mcp', rpc('tools/call', { name: 'get_area_reports', arguments: { district: 'Dhaka' } }))).response.json()
  assert.equal(outside.result.isError, true, 'unlicensed district is refused')
  await check('own photo', 200, `/api/scans/${id}/image`, { user: farmer })
  const pdf = await (await check('report', 200, `/api/scans/${id}/report`, { user: farmer })).response.arrayBuffer()
  assert.equal(Buffer.from(pdf).subarray(0, 5).toString(), '%PDF-')

  await check('survey', 200, '/api/surveys', { user: farmer, json: { farmId: farm.id, smokeSeen: true } })
  await check('full survey', 200, '/api/surveys', { user: farmer, json: { farmId: farm.id, smokeSeen: true, smokeFrequency: 'daily', fishKill: true, arsenicTest: 'unsafe', yellowing: 'tips' } })
  await check('survey rejects an unknown choice', 400, '/api/surveys', { user: farmer, json: { farmId: farm.id, arsenicTest: 'maybe' } })
  await check('plot money figures saved', 200, `/api/farms/${farm.id}`, { user: farmer, method: 'PATCH', json: { name: farm.name, irrigationSource: farm.irrigationSource, pricePerMaund: '1200', expectedMaund: '20', sprayCostBdt: '800' } })
  assert.ok((await (await check('dashboard shows crop value', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('24,000'))
  await check("spray on someone else's plot", 404, '/api/sprays', { user: other, json: { farmId: farm.id } })
  await check('spray record', 201, '/api/sprays', { user: farmer, json: { farmId: farm.id } })

  // Neighbour signals: opt-in only, and nothing that says who or where.
  const beside = { name: 'Beside', district: farm.district, lat: String(farm.lat + 0.001), lng: String(farm.lng), areaDecimal: '10', irrigationSource: 'canal' }
  const { id: besideId } = await (await check('neighbour registers a plot alongside', 201, '/api/farms', { user: other, json: beside })).response.json()
  const nearby = async () => (await (await check('dashboard of the first farmer', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text())
  await check('unshared spray by the neighbour', 201, '/api/sprays', { user: other, json: { farmId: besideId } })
  assert.ok(!(await nearby()).includes('A neighbouring plot reported spraying'), 'an unshared spray is not announced')
  await check('shared spray by the neighbour', 201, '/api/sprays', { user: other, json: { farmId: besideId, shared: true } })
  await check('water report needs a sign', 400, '/api/water-reports', { user: other, json: { farmId: besideId, source: 'canal' } })
  await check("water report on someone else's plot", 404, '/api/water-reports', { user: farmer, json: { farmId: besideId, source: 'canal', fishKill: true } })
  for (let i = 0; i < 2; i++) await check('water report', 201, '/api/water-reports', { user: other, json: { farmId: besideId, source: 'canal', fishKill: true } })
  const page = await nearby()
  assert.ok(page.includes('A neighbouring plot reported spraying'), 'shared spray is announced')
  assert.ok(page.includes('within 1 km (1 report)'), 'a repeated report counts once')
  assert.ok(!page.includes('Beside'), 'the neighbouring plot is not named')
  // Field reports: role gates, no self-approval, only approved ones reach farmers.
  const officerLogin = (await check('officer login again', 200, '/api/auth/login', { json: { email: 'officer1@gmail.com', password } })).cookie
  const worker = (await check('field worker login', 200, '/api/auth/login', { json: { email: 'field1@gmail.com', password } })).cookie
  // Field workers label shared scans blind too, in their own columns; an officer's label is untouched.
  assert.ok(!/primaryCause|spraySuppressed/.test(await (await check('worker labelling page', 200, '/officer', { user: worker })).response.text()), 'worker page leaks the verdict')
  const workerLabel = await (await check('worker labels blind', 200, `/api/scans/${sharedId}/verify`, { user: worker, json: { cause: 'biotic', method: 'field_visual' } })).response.json()
  assert.ok(workerLabel.app?.primaryCause, 'verdict revealed after the worker label')
  await check("a worker's label is not overwritten", 404, `/api/scans/${sharedId}/verify`, { user: worker, json: { cause: 'healthy', method: 'field_visual' } })
  assert.equal(execSync(`sqlite3 prisma/smoke.db "select officerCause || '/' || fieldCause from Scan where id='${sharedId}'"`, { encoding: 'utf8' }).trim(), 'abiotic/biotic', 'officer and worker labels kept apart')
  assert.ok((await (await check('evaluate shows worker labels', 200, '/evaluate')).response.text()).includes('Field workers labelled 1 scans blind'))
  // Admin: creates staff accounts and switches them off; a switched-off account is signed out everywhere.
  const admin = (await check('admin login', 200, '/api/auth/login', { json: { email: 'admin1@gmail.com', password } })).cookie
  await check('farmer cannot open the team page', 307, '/admin/team', { user: farmer })
  await check('officer cannot list staff', 403, '/api/admin/team', { user: officerLogin })
  await check('team page', 200, '/admin/team', { user: admin })
  const staff = { email: 'temp.worker@example.com', name: 'Temp Worker', role: 'field', district: 'Gazipur', password }
  await check('staff account needs a valid role', 400, '/api/admin/team', { user: admin, json: { ...staff, role: 'admin' } })
  const { id: tempId } = await (await check('admin creates a field worker', 201, '/api/admin/team', { user: admin, json: staff })).response.json()
  await check('the same email twice', 409, '/api/admin/team', { user: admin, json: staff })
  const temp = (await check('new worker signs in', 200, '/api/auth/login', { json: { email: staff.email, password } })).cookie
  await check('new worker opens field reports', 200, '/field', { user: temp })
  await check('admin cannot switch off a farmer here', 404, `/api/admin/team/${execSync(`sqlite3 prisma/smoke.db "select id from User where email='farmer1@gmail.com'"`, { encoding: 'utf8' }).trim()}`, { user: admin, method: 'PATCH', json: { active: false } })
  await check('admin switches the worker off', 200, `/api/admin/team/${tempId}`, { user: admin, method: 'PATCH', json: { active: false } })
  await check('switched-off worker cannot sign in', 403, '/api/auth/login', { json: { email: staff.email, password } })
  await check("switched-off worker's old cookie stops working", 401, '/api/account/export', { user: temp })
  await check('admin switches the worker back on', 200, `/api/admin/team/${tempId}`, { user: admin, method: 'PATCH', json: { active: true } })
  await check('worker signs in again', 200, '/api/auth/login', { json: { email: staff.email, password } })
  passed += 2
  const observation = (over = {}) => {
    const body = new FormData()
    for (const [k, v] of Object.entries({ clientId: 'smoke-report-1', category: 'smoke_air', severity: '3', note: '=SECRET note', lat: String(farm.lat), lng: String(farm.lng), ...over })) body.set(k, v)
    return { method: 'POST', body }
  }
  await check('a farmer cannot file a field report', 403, '/api/field-reports', { user: farmer, ...observation() })
  await check('field report outside Bangladesh', 400, '/api/field-reports', { user: worker, ...observation({ lat: '51' }) })
  const { id: reportId } = await (await check('field report', 201, '/api/field-reports', { user: worker, ...observation() })).response.json()
  await check('the same report sent again is not doubled', 200, '/api/field-reports', { user: worker, ...observation() })
  await check('a measurement out of range', 400, '/api/field-reports', { user: worker, ...observation({ clientId: 'smoke-m-1', category: 'soil', m_soilPh: '14' }) })
  await check('a measurement from another category', 400, '/api/field-reports', { user: worker, ...observation({ clientId: 'smoke-m-2', category: 'water', m_soilPh: '6' }) })
  await check('a report with measurements, placed on the map', 201, '/api/field-reports', { user: worker, ...observation({ clientId: 'smoke-m-3', category: 'soil', m_soilPh: '5.2', m_soilEc: '1.4', locatedBy: 'map', accuracyM: '900' }) })
  assert.equal(execSync(`sqlite3 prisma/smoke.db "select locatedBy || '/' || ifnull(accuracyM, 'none') || '/' || measures from FieldReport where clientId='smoke-m-3'"`, { encoding: 'utf8' }).trim(), 'map/none/{"soilPh":5.2,"soilEc":1.4}', 'map position stored without a GPS accuracy')
  passed++
  const reaches = async () => (await (await check('dashboard near the report', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('Approved field report within')
  assert.ok(!(await reaches()), 'an unapproved report does not reach farmers')
  await check('a worker cannot approve', 403, `/api/field-reports/${reportId}`, { user: worker, method: 'PATCH', json: { status: 'verified' } })
  await check('a worker cannot download the CSV', 403, '/api/field-reports', { user: worker })
  const { id: ownId } = await (await check('officer files a report', 201, '/api/field-reports', { user: officerLogin, ...observation({ clientId: 'smoke-report-2' }) })).response.json()
  await check('nobody approves their own report', 404, `/api/field-reports/${ownId}`, { user: officerLogin, method: 'PATCH', json: { status: 'verified' } })
  await check('officer approves', 200, `/api/field-reports/${reportId}`, { user: officerLogin, method: 'PATCH', json: { status: 'verified' } })
  await check('a decision is not overwritten', 404, `/api/field-reports/${reportId}`, { user: officerLogin, method: 'PATCH', json: { status: 'rejected' } })
  assert.ok(await reaches(), 'an approved report reaches a nearby farmer')
  const reportCsv = await (await check('officer downloads the CSV', 200, '/api/field-reports', { user: officerLogin })).response.text()
  assert.ok(reportCsv.includes("'=SECRET note"), 'CSV formula is neutralised')
  assert.ok(reportCsv.includes('Soil pH 5.2 · Soil EC (dS/m) 1.4') && reportCsv.includes(',map,'), 'CSV carries measurements and how the position was found')
  const withPhoto = observation({ clientId: 'smoke-report-3' })
  withPhoto.body.set('image', new Blob([readFileSync('public/demo_abiotic_leaf.jpg')]), 'photo.jpg')
  const { id: photoId } = await (await check('field report with a photo', 201, '/api/field-reports', { user: worker, ...withPhoto })).response.json()
  await check('the worker sees their photo', 200, `/api/field-reports/${photoId}/image`, { user: worker })
  await check('the district officer sees it', 200, `/api/field-reports/${photoId}/image`, { user: officerLogin })
  await check('a farmer does not', 404, `/api/field-reports/${photoId}/image`, { user: farmer })
  await check('an admin sees any photo', 200, `/api/field-reports/${photoId}/image`, { user: admin })
  await check('field page', 200, '/field', { user: worker })
  assert.ok((await (await check('plot risk on the dashboard', 200, `/dashboard?farm=${farm.id}`, { user: farmer })).response.text()).includes('Risk indicator for this plot'))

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
  // Spec bug 1: only a person's finding counts as earlier evidence, never the app's own score.
  const { id: next } = await (await check('scan after a confirmed finding', 201, '/api/scans', { user: farmer, ...form('public/demo_abiotic_leaf.jpg') })).response.json()
  assert.ok((await (await check('next result', 200, `/scan/${next}`, { user: farmer })).response.text()).includes('Smoke or chemical damage confirmed here before'), 'a confirmed finding counts')
  // Spec bug 10: no export answers a signed-out request.
  for (const path of ['/api/dealer/export', '/api/field-reports', `/api/scans/${id}/report`, `/api/scans/${id}/image`, '/api/partner/feed']) await check(`signed-out ${path}`, 401, path)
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
  for (const path of ['/', '/demo', '/try', '/data', '/manifest.webmanifest']) await check(`public ${path}`, 200, path)
  const research = await (await check('public /research', 200, '/research')).response.text()
  assert.ok(research.includes('Heavy-metal score calculator') && research.includes('not a soil measurement'), 'research page has the metal calculator')
  const evaluate = await (await check('public /evaluate', 200, '/evaluate')).response.text()
  assert.ok(evaluate.includes('What each kind of evidence changes') && evaluate.includes('Synthetic:'), 'evaluate page shows the ablation, stamped synthetic')
  assert.ok(evaluate.includes('Macro-F1'), 'evaluate page shows macro-F1')
  assert.ok(evaluate.includes('saved measurement run') && evaluate.includes('npm run cost'), 'evaluate page shows the saved cost run when no real scan is measured')
  passed += 3
  console.log(`smoke: ${passed} checks passed`)
} finally {
  server.kill()
  cleanUp()
}
