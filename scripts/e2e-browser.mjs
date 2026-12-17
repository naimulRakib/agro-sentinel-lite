/**
 * Clicks through the real forms in a headless browser: sign-up, plot, survey, spray log, water test,
 * scan with the sample photo, officer finding, wind replay, PDF and verify page, assistant,
 * offline scan queue, export and account deletion. Uses its own throwaway database, no AI key.
 *
 * Not part of CI (it needs a browser download of about 200 MB). Run it by hand:
 *
 *   npm run build
 *   npx --yes playwright@latest install chromium --only-shell   # once
 *   npm install --no-save playwright@latest
 *   node scripts/e2e-browser.mjs
 */
import { execSync, spawn } from 'node:child_process'
import { rmSync } from 'node:fs'

const PORT = 3997
const env = { ...process.env, DATABASE_URL: 'file:./e2e.db', UPLOAD_DIR: 'uploads-e2e', AUTH_SECRET: 'e2e-test-secret-e2e-test-secret-1', GEMINI_API_KEY: '' }
const cleanUp = () => { rmSync('prisma/e2e.db', { force: true }); rmSync('prisma/e2e.db-journal', { force: true }); rmSync('uploads-e2e', { recursive: true, force: true }) }
cleanUp()
execSync('npx prisma db push --skip-generate && npx tsx prisma/seed.ts', { env, stdio: 'ignore' })
const server = spawn('node_modules/.bin/next', ['start', '-p', String(PORT)], { env, stdio: 'ignore' })
for (let i = 0; ; i++) {
  if (await fetch(`http://localhost:${PORT}/login`).then((r) => r.ok, () => false)) break
  if (i > 60) { server.kill(); cleanUp(); throw new Error('server did not start (run npm run build first)') }
  await new Promise((r) => setTimeout(r, 500))
}
process.on('exit', () => { server.kill(); cleanUp() })
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const BASE = `http://localhost:${PORT}`
const LEAF = 'public/demo_abiotic_leaf.jpg'
const DB = 'prisma/e2e.db'
const results = []
const step = async (name, fn) => {
  try { await fn(); results.push(['PASS', name]) } catch (e) { results.push(['FAIL', name, String(e.message).split('\n')[0] + ' @ ' + (String(e.stack).split('\n').find((l) => l.includes('e2e.mjs')) || '')]) }
}
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await ctx.newPage()
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource.*(40[0-9]|50[0-9])/.test(m.text()) && consoleErrors.push(`${page.url()} ${m.text()}`))
page.on('pageerror', (e) => consoleErrors.push(`${page.url()} ${e.message}`))
page.on('dialog', (d) => d.accept())
let scanUrl

await step('sign up through the form', async () => {
  await page.goto(`${BASE}/signup`)
  await page.getByLabel(/^Name/).fill('E2E Farmer')
  await page.getByLabel(/^Email/).fill('e2e@example.com')
  await page.getByLabel(/^Password/).fill('e2e-password-1')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/dashboard')
  assert.ok(await page.getByText('Register a plot').isVisible())
})

await step('wrong password on login shows an error', async () => {
  const c2 = await browser.newContext(); const p2 = await c2.newPage()
  await p2.goto(`${BASE}/login`)
  await p2.getByLabel(/^Email/).fill('e2e@example.com')
  await p2.getByLabel(/^Password/).fill('wrong-password')
  await p2.getByRole('button', { name: 'Log in' }).click()
  await p2.getByText('Wrong email or password').waitFor()
  await c2.close()
})

await step('register a plot through the form', async () => {
  await page.goto(`${BASE}/farm/setup`)
  await page.getByLabel(/^Plot name/).fill('E2E plot')
  await page.getByLabel('Latitude').fill('23.858')
  await page.getByLabel('Longitude').fill('90.266')
  await page.getByLabel(/^Area in decimals/).fill('30')
  await page.getByLabel(/^Irrigation water/).selectOption('tubewell')
  await page.getByRole('button', { name: 'Save plot' }).click()
  await page.waitForURL('**/dashboard')
  await page.getByText('Spray weather, next 48 hours').waitFor({ timeout: 30000 })
})

await step('plan shows the tubewell test item (no district arsenic data)', async () => {
  await page.getByText('We have no arsenic record for your district').waitFor()
})

await step('a plot outside Bangladesh is refused', async () => {
  await page.goto(`${BASE}/farm/setup`)
  await page.getByLabel(/^Plot name/).fill('Far away')
  await page.getByLabel('Latitude').fill('48.8')
  await page.getByLabel('Longitude').fill('2.35')
  await page.getByLabel(/^Area in decimals/).fill('30')
  await page.getByRole('button', { name: 'Save plot' }).click()
  await page.getByText('must be in Bangladesh').waitFor()
})

await step('weekly survey saves', async () => {
  await page.goto(`${BASE}/survey`)
  await page.getByLabel(/Did you see smoke/).check()
  await page.getByRole('button', { name: 'Save answers' }).click()
  await page.getByText('Saved for this week').waitFor()
})

await step('spray log records a spray and the window reacts', async () => {
  await page.goto(`${BASE}/dashboard`)
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: /I sprayed just now/ }).click()])
  await page.getByText('Spray weather, next 48 hours').waitFor({ timeout: 30000 })
  const saved = execSync(`sqlite3 ${DB} "select count(*) from SprayEvent where farmId=(select id from Farm where name='E2E plot')"`).toString().trim()
  assert.equal(saved, '1')
  // At this plot the pollution reason outranks the re-entry reason, so every hour says why spraying is blocked.
  assert.ok(await page.locator('[title*="Pollution evidence: do not spray"], [title*="Sprayed less than"]').count() > 0)
})

await step('water test form: over the limit changes the plan, delete removes it', async () => {
  await page.goto(`${BASE}/dashboard`); await page.waitForLoadState('networkidle')
  await page.getByRole('link', { name: /Edit this plot/ }).click()
  await page.getByLabel(/^Arsenic/).fill('0.2')
  await page.getByLabel(/^Date tested/).fill(new Date().toISOString().slice(0, 10))
  await page.getByRole('button', { name: 'Save result' }).click()
  await page.getByText('above the FAO limit').waitFor()
  await page.waitForLoadState('networkidle')
  await page.goto(`${BASE}/dashboard`)
  await page.getByText('above the FAO limit for irrigation water').waitFor({ timeout: 30000 })
  await page.getByRole('link', { name: /Edit this plot/ }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.waitForURL('**/dashboard'); await page.waitForLoadState('networkidle')
  await page.getByText('Spray weather, next 48 hours').waitFor({ timeout: 30000 })
  assert.equal(await page.getByText('above the FAO limit for irrigation water').count(), 0)
})

await step('a water test dated in the future is refused', async () => {
  await page.goto(`${BASE}/dashboard`)
  await page.getByRole('link', { name: /Edit this plot/ }).click()
  const r = await ctx.request.post(`${BASE}/api/lab-results`, { data: { farmId: page.url().split('/farm/')[1], takenOn: '2999-01-01', arsenic: 0.1 } })
  assert.equal(r.status(), 400)
})

await step('scan the sample leaf, get a verdict with reasons and a map', async () => {
  await page.goto(`${BASE}/scan`)
  await page.setInputFiles('input[type=file]', LEAF)
  await Promise.all([page.waitForURL(/\/scan\/[^/]+$/, { timeout: 90000 }), page.locator('form button.btn-primary').click()])
  scanUrl = page.url()
  await page.getByText('Why?').first().waitFor()
  await page.getByText('Wind replay').first().waitFor()
  assert.ok(await page.getByText(/Do not spray|Not sure|Most likely/).first().isVisible())
})

await step('a failing or very slow upload says so and offers a retry', async () => {
  const slow = await ctx.newPage()
  await slow.clock.install()
  await slow.goto(`${BASE}/scan`)
  await slow.waitForLoadState('networkidle')
  await slow.setInputFiles('input[type=file]', LEAF)
  await slow.route('**/api/scans', (route) => route.fulfill({ status: 500, body: '{}' }))
  await slow.locator('form button.btn-primary').click()
  await slow.getByText(/server had a problem/).waitFor()
  await slow.unroute('**/api/scans')
  await slow.route('**/api/scans', () => {}) // never answers
  const sent = slow.waitForRequest('**/api/scans')
  await slow.getByRole('button', { name: /Try again/ }).click()
  await sent
  await slow.clock.fastForward(16000)
  await slow.getByText(/Still working/).waitFor()
  await slow.clock.fastForward(50000)
  await slow.getByText(/taking too long/).waitFor()
  await slow.close()
})

await step('officer finding saves', async () => {
  await page.locator('select.form-input').selectOption('abiotic')
  await page.getByText('Saved.').waitFor()
})

await step('wind replay slider and play button work', async () => {
  const before = await page.locator('input[aria-label=Hour]').inputValue()
  await page.getByRole('button', { name: 'Play' }).click()
  await page.waitForTimeout(2500)
  const after = await page.locator('input[aria-label=Hour]').inputValue()
  assert.notEqual(before, after, 'slider did not advance')
})

await step('PDF report downloads and its QR code target verifies', async () => {
  const r = await ctx.request.get(`${scanUrl.replace(BASE, BASE)}/report`.replace('/scan/', '/api/scans/'))
  assert.equal(r.status(), 200)
  assert.equal((await r.body()).subarray(0, 5).toString(), '%PDF-')
  const hash = execSync(`sqlite3 ${DB} "select sha256 from Report limit 1"`).toString().trim()
  assert.match(hash, /^[a-f0-9]{64}$/)
  const anon = await browser.newContext(); const p2 = await anon.newPage()
  await p2.goto(`${BASE}/verify/${hash}`)
  await p2.getByText('The stored record matches this report.').waitFor()
  await p2.goto(`${BASE}/verify/${'0'.repeat(64)}`)
  await p2.getByText('No report with this code exists here.').waitFor()
  await anon.close()
})

await step('assistant answers from the plot data (no AI key: keyword fallback)', async () => {
  await page.goto(`${BASE}/dashboard`)
  await page.locator('#ask').fill('Is it safe to spray today?')
  await page.getByRole('button', { name: 'Go' }).click()
  await page.waitForTimeout(3000)
  const text = await page.locator('main').innerText()
  assert.ok(/spray|স্প্রে/i.test(text))
})

await step('offline scan is queued and sent when the connection returns', async () => {
  await page.goto(`${BASE}/scan`)
  await page.waitForLoadState('networkidle')
  await page.setInputFiles('input[type=file]', LEAF)
  await ctx.setOffline(true)
  await page.locator('form button.btn-primary').click()
  await page.getByText(/photo is saved|waiting to be sent/).first().waitFor({ timeout: 15000 })
  await ctx.setOffline(false)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.getByText(/saved photo\(s\) sent/).waitFor({ timeout: 60000 })
})

await step('officer note and dashboard history cards render with data', async () => {
  await page.goto(`${BASE}/dashboard`)
  await page.getByText('Scan history for this plot').waitFor({ timeout: 30000 })
  await page.getByRole('link', { name: /Note for the officer/ }).click()
  await page.getByText('Officer\'s notes').waitFor()
  await page.getByText('Smoke or chemical').first().waitFor()
})

await step('complaint letter opens in Bangla for a pollution result only', async () => {
  await page.goto(scanUrl)
  const link = page.getByRole('link', { name: /Complaint letter/ })
  if (await link.count()) {
    await link.click()
    await page.getByText('বিষয়:').waitFor()
    await page.getByText('পরীক্ষাগারের ফলাফল নয়').waitFor()
  } else {
    const r = await page.goto(`${scanUrl}/complaint`)
    assert.equal(r.status(), 404)
  }
})

await step('language switch turns the farmer screens to Bangla and back', async () => {
  await page.goto(`${BASE}/dashboard`)
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'বাংলায় দেখুন' }).click()])
  await page.getByText('স্প্রে করার আবহাওয়া').waitFor()
  await page.goto(scanUrl)
  await page.getByText('কেন এই ফল').first().waitFor()
  await page.goto(`${BASE}/survey`)
  await page.getByRole('button', { name: 'উত্তর রাখুন' }).click()
  await page.getByText('এই সপ্তাহের উত্তর রাখা হয়েছে').waitFor()
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'View in English' }).click()])
  await page.getByRole('button', { name: 'Save answers' }).waitFor()
})

await step('a drawn boundary measures the area, and typing another position drops it', async () => {
  await page.goto(`${BASE}/farm/setup`)
  await page.waitForLoadState('networkidle')
  const map = page.locator('.leaflet-container')
  await map.click({ position: { x: 200, y: 140 } }) // zooms in
  await page.waitForTimeout(1000)
  await page.getByRole('button', { name: 'Draw the boundary' }).click()
  for (const [x, y] of [[150, 100], [250, 100], [250, 190], [150, 190]]) { await map.click({ position: { x, y } }); await page.waitForTimeout(350) }
  await page.getByText('Measured area').waitFor()
  const boundary = page.locator('input[name=boundary]')
  assert.equal(JSON.parse(await boundary.inputValue()).length, 4)
  const area = Number(await page.getByLabel(/^Area in decimals/).inputValue())
  assert.ok(area > 1 && area < 5000, `area ${area}`)
  await page.getByLabel('Latitude').fill('23.9')
  assert.equal(await boundary.inputValue(), '')
  assert.equal(await page.getByText('Measured area').count(), 0)
})

await step('a water report from the dashboard is accepted', async () => {
  await page.goto(`${BASE}/dashboard`)
  await page.getByText('Report polluted water nearby').click()
  await page.getByRole('button', { name: 'Send report' }).click()
  await page.getByText('Tick what you saw first').waitFor()
  await page.getByLabel('Fish have died').check()
  await page.getByRole('button', { name: 'Send report' }).click()
  await page.getByText('Sent. Nearby farmers').waitFor()
})

await step('a field worker files a report with a measurement, placed on the map because GPS is rough, and the officer approves it', async () => {
  const as = async (email, lands) => {
    const c = await browser.newContext({ geolocation: { latitude: 23.999, longitude: 90.42, accuracy: 500 }, permissions: ['geolocation'] })
    const p = await c.newPage()
    await p.goto(`${BASE}/login`)
    await p.getByLabel(/^Email/).fill(email)
    await p.getByLabel(/^Password/).fill('12345678')
    await p.getByRole('button', { name: 'Log in' }).click()
    await p.waitForURL(lands)
    return { c, p }
  }
  const worker = await as('field1@gmail.com', '**/field')
  await worker.p.getByRole('button', { name: 'Use my location' }).click()
  await worker.p.waitForFunction(() => document.querySelector('input[name=lat]').value)
  await worker.p.getByText('GPS is only accurate to about 500 m').waitFor()
  const map = worker.p.getByRole('region', { name: 'Map to place the report' })
  await map.locator('.leaflet-container, .leaflet-pane').first().waitFor({ state: 'attached' })
  await map.click({ position: { x: 120, y: 120 } })
  await worker.p.getByText('Placed on the map.').waitFor()
  await worker.p.getByLabel('What is it about?').selectOption('soil')
  await worker.p.getByLabel('Soil pH').fill('5.4')
  await worker.p.getByLabel('Note').fill('E2E observation')
  await worker.p.setInputFiles('input[type=file]', LEAF)
  await worker.p.getByRole('button', { name: 'Send for approval' }).click()
  await worker.p.getByText('Waiting for approval').waitFor()
  const officer = await as('officer1@gmail.com', '**/officer')
  await officer.p.goto(`${BASE}/field`)
  await officer.p.getByText('E2E observation').waitFor()
  await officer.p.getByText('Soil pH 5.4').waitFor()
  await officer.p.getByText(', placed on the map').waitFor()
  await officer.p.getByRole('button', { name: 'Approve' }).click()
  await officer.p.getByText('Nothing waiting').waitFor()
  await worker.p.reload()
  await worker.p.getByText('Approved', { exact: true }).waitFor()
  await worker.c.close(); await officer.c.close()
})

await step('account export downloads without secrets', async () => {
  const r = await ctx.request.get(`${BASE}/api/account/export`)
  const t = await r.text()
  assert.equal(r.status(), 200)
  assert.ok(!t.includes('passwordHash') && !t.includes('imagePath') && t.includes('E2E plot'))
})

await step('delete account: wrong password refused, right password removes everything', async () => {
  await page.goto(`${BASE}/account`)
  await page.getByLabel(/^Password/).fill('nope-nope-nope')
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.getByText('Wrong password').waitFor()
  await page.getByLabel(/^Password/).fill('e2e-password-1')
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.waitForURL(`${BASE}/`)
  const left = execSync(`sqlite3 ${DB} "select (select count(*) from User where email='e2e@example.com'),(select count(*) from Farm where name='E2E plot')"`).toString().trim()
  assert.equal(left, '0|0')
  await page.goto(`${BASE}/dashboard`)
  assert.ok(page.url().includes('/login'))
})

await browser.close()
for (const r of results) console.log(r.join(' | '))
console.log(consoleErrors.length ? 'CONSOLE ERRORS:\n' + consoleErrors.join('\n') : 'no console errors')
process.exit(results.some((r) => r[0] === 'FAIL') ? 1 : 0)
