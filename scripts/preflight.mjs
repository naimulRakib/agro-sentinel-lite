/**
 * Pre-show check of a running copy of the app, from the machine that will show it.
 *
 *   node scripts/preflight.mjs http://192.168.0.12:3000            # the address the audience's phones will use
 *   node scripts/preflight.mjs http://localhost:3000 --no-scan      # skip the test scan
 *
 * It signs in as each demo account, opens the main pages, checks weather, map tiles and the photo model,
 * and (unless --no-scan) makes one real scan with the sample leaf, downloads its PDF, then deletes the scan.
 * Reads GEMINI_API_KEY from .env on this machine to ask Google which models answer; the key is never printed.
 * Exit code 1 if any check FAILs.
 */
import { readFileSync, statfsSync } from 'node:fs'
import { networkInterfaces } from 'node:os'

const args = process.argv.slice(2)
const BASE = (args.find((a) => !a.startsWith('--')) ?? 'http://localhost:3000').replace(/\/$/, '')
const SCAN = !args.includes('--no-scan')
const PASSWORD = '12345678'
const results = []
const report = (status, name, note = '') => results.push({ status, name, note })

async function call(path, { cookie, json, body, method } = {}) {
  const headers = { ...(cookie && { cookie }), ...(json && { 'content-type': 'application/json' }) }
  const response = await fetch(BASE + path, { method: method ?? (json || body ? 'POST' : 'GET'), headers, body: json ? JSON.stringify(json) : body, redirect: 'manual', signal: AbortSignal.timeout(90_000) })
  return response
}
async function step(name, fn) {
  try { await fn() } catch (error) { report('FAIL', name, String(error?.message ?? error).split('\n')[0]) }
}

// Where the phones will connect.
const host = new URL(BASE).hostname
if (host === 'localhost' || host === '127.0.0.1') {
  const wifi = Object.values(networkInterfaces()).flat().find((i) => i?.family === 'IPv4' && !i.internal)?.address
  report('WARN', 'Address', `phones cannot open localhost from a QR code${wifi ? `; use http://${wifi}:${new URL(BASE).port || 80}` : ''}`)
} else report('PASS', 'Address', BASE)

await step('Server and database', async () => {
  const r = await call('/api/health').catch(() => null)
  if (!r) {
    console.log(`FAIL  Nothing answers at ${BASE}. Start the app (npm run demo) and check the address.`)
    process.exit(1)
  }
  if (!r.ok) throw new Error(`health answered ${r.status}`)
  // A wrong clock moves the 7-day wind window and every time on screen.
  const skewMin = Math.abs(Date.parse(r.headers.get('date')) - Date.now()) / 60_000
  report(skewMin > 5 ? 'WARN' : 'PASS', 'Server and database', skewMin > 5 ? `server clock is ${Math.round(skewMin)} min off this machine` : 'answering')
})

const cookies = {}
for (const [role, email, lands] of [['farmer', 'farmer1@gmail.com', '/dashboard'], ['dealer', 'dealer1@gmail.com', '/dealer'], ['officer', 'officer1@gmail.com', '/officer'], ['field', 'field1@gmail.com', '/field'], ['admin', 'admin1@gmail.com', '/admin/team']]) {
  await step(`Log in: ${role}`, async () => {
    const r = await call('/api/auth/login', { json: { email, password: PASSWORD } })
    if (r.status !== 200) throw new Error(`${email} answered ${r.status} (run npm run db:setup?)`)
    cookies[role] = r.headers.get('set-cookie').split(';')[0]
    const page = await call(lands, { cookie: cookies[role] })
    if (page.status !== 200) throw new Error(`${lands} answered ${page.status}`)
    report('PASS', `Log in: ${role}`, `${email} opens ${lands}`)
  })
}

let plots = []
await step('Farmer dashboard', async () => {
  plots = await (await call('/api/farms', { cookie: cookies.farmer })).json()
  const text = await (await call('/dashboard', { cookie: cookies.farmer })).text()
  if (text.includes('Weather is unavailable')) return report('FAIL', 'Weather', 'Open-Meteo did not answer: no smoke exposure, wind map or spray window. Check the internet connection')
  const stamp = text.match(/Weather (updated|from) [^<.]+/)?.[0] ?? 'no time shown'
  report(stamp.startsWith('Weather from') ? 'WARN' : 'PASS', 'Weather', stamp)
  report(text.includes('Around this plot, right now') ? 'PASS' : 'FAIL', 'Dashboard', `${plots.length} plots; map section ${text.includes('Around this plot, right now') ? 'present' : 'missing'}`)
})

for (const [name, url] of [['Street map tiles', 'https://tile.openstreetmap.org/12/3012/1747.png'], ['Satellite tiles', 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/12/1747/3012']]) {
  await step(name, async () => {
    const r = await fetch(url, { headers: { 'user-agent': 'agrosentinel-preflight' }, signal: AbortSignal.timeout(10_000) })
    report(r.ok ? 'PASS' : 'WARN', name, r.ok ? 'reachable' : `answered ${r.status}: maps would be blank`)
  }).catch(() => {})
}
// A failed tile fetch is a blank map, not a broken demo.
for (const r of results) if (r.status === 'FAIL' && /tiles/.test(r.name)) r.status = 'WARN'

await step('Photo model', async () => {
  let env = ''
  try { env = readFileSync('.env', 'utf8') } catch {}
  const value = (name) => env.match(new RegExp(`^${name}="?([^"\\n]*)"?`, 'm'))?.[1] ?? ''
  const key = value('GEMINI_API_KEY')
  if (!key) return report('WARN', 'Photo model', 'no GEMINI_API_KEY in .env here: scans will answer "not sure"')
  const main = value('GEMINI_MODEL') || 'gemini-3.5-flash-lite'
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(10_000) })
  if (!r.ok) return report('FAIL', 'Photo model', `Google refused the key (${r.status})`)
  const names = new Set((await r.json()).models.map((m) => m.name.replace('models/', '')))
  const backups = ['gemini-3.1-flash-lite', 'gemini-2.5-flash'].filter((m) => names.has(m))
  report(names.has(main) ? 'PASS' : backups.length ? 'WARN' : 'FAIL', 'Photo model', `${main} ${names.has(main) ? 'available' : 'NOT available'}; backups available: ${backups.join(', ') || 'none'}`)
})

await step('Public pages', async () => {
  const bad = []
  for (const path of ['/', '/demo', '/try', '/research', '/evaluate', '/data']) if ((await call(path)).status !== 200) bad.push(path)
  report(bad.length ? 'FAIL' : 'PASS', 'Public pages', bad.length ? `not opening: ${bad.join(', ')}` : '/, /demo, /try, /research, /evaluate, /data')
})

if (SCAN) await step('Test scan', async () => {
  const plot = plots.find((p) => p.district === 'Narayanganj') ?? plots[0]
  if (!plot) throw new Error('the demo farmer has no plot')
  const form = new FormData()
  form.set('farmId', plot.id)
  form.set('image', new Blob([readFileSync('public/demo_abiotic_leaf.jpg')], { type: 'image/jpeg' }), 'leaf.jpg')
  const started = Date.now()
  const r = await call('/api/scans', { cookie: cookies.farmer, body: form })
  if (r.status !== 201) throw new Error(`scan answered ${r.status}`)
  const { id } = await r.json()
  try {
    const page = await (await call(`/scan/${id}`, { cookie: cookies.farmer })).text()
    const verdict = page.match(/Do not spray[^<]*|Not sure[^<]*|Most likely/)?.[0] ?? 'a verdict'
    const photo = page.includes('The photo could not be analysed') ? 'photo NOT analysed'
      : page.includes('reused from an earlier scan') ? 'photo analysis reused from an earlier scan (no model call made)' : 'photo analysed live'
    report(photo.startsWith('photo NOT') ? 'WARN' : 'PASS', 'Test scan', `${plot.name}: ${verdict.trim()}; ${photo}; ${((Date.now() - started) / 1000).toFixed(1)} s`)
    const pdf = Buffer.from(await (await call(`/api/scans/${id}/report`, { cookie: cookies.farmer })).arrayBuffer())
    report(pdf.subarray(0, 5).toString() === '%PDF-' ? 'PASS' : 'FAIL', 'Evidence report', pdf.subarray(0, 5).toString() === '%PDF-' ? `PDF, ${Math.round(pdf.length / 1024)} KB` : 'not a PDF')
  } finally {
    await call(`/api/scans/${id}`, { cookie: cookies.farmer, method: 'DELETE' }) // leave the demo data as it was
  }
})

if (host === 'localhost' || host === '127.0.0.1' || Object.values(networkInterfaces()).flat().some((i) => i?.address === host)) {
  await step('Disk space', async () => {
    const s = statfsSync('.')
    const gb = (s.bavail * s.bsize) / 1e9
    report(gb < 3 ? 'WARN' : 'PASS', 'Disk space', `${gb.toFixed(1)} GB free${gb < 3 ? ': a rebuild may fail' : ''}`)
  })
}

const width = Math.max(...results.map((r) => r.name.length))
for (const r of results) console.log(`${r.status.padEnd(4)}  ${r.name.padEnd(width)}  ${r.note}`)
const fails = results.filter((r) => r.status === 'FAIL').length
console.log(fails ? `\n${fails} check(s) failed. Fix them before going on stage.` : '\nReady. Warnings above are worth a look.')
process.exit(fails ? 1 : 0)
