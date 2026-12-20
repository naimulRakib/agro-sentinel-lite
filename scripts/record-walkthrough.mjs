/**
 * Records the captioned walkthrough video (docs/video/AgroSentinel-walkthrough.mp4) from a running
 * copy of the app: the scripted kiln case, a live scan on the Narayanganj demo plot, the dashboard,
 * a blind officer label, the partner views, the accuracy page and the complaint letter.
 *
 * It writes to the app's database (one scan, one officer label, one report), so point it at a demo
 * copy, not at the database you will present from. With --share it first adds one shared Gazipur
 * scan so the officer has something to label. Needs the demo seed and a GEMINI_API_KEY in that
 * copy for a fresh photo analysis (without one the scan still runs). Not part of CI:
 *
 *   npm install --no-save playwright && npx playwright install chromium
 *   node scripts/record-walkthrough.mjs http://localhost:3000 --share
 *
 * The video is converted to H.264 MP4 when ffmpeg is installed; otherwise the WebM is kept.
 */
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'

const B = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const SHARE = process.argv.includes('--share')
const OUT = 'docs/video'
const TMP = `${OUT}/.recording`
const W = 1280, H = 720

const INIT = `(() => {
  if (!/^http/.test(location.protocol)) return
  const css = '#dv-cap{position:fixed;left:0;right:0;bottom:0;z-index:2147483646;pointer-events:none;background:rgba(14,32,22,.92);color:#fff;font:500 21px/1.35 system-ui,-apple-system,sans-serif;padding:14px 48px 16px;display:none}'
    + '#dv-cap b{color:#b8e0a0;font-weight:600}'
    + '#dv-step{position:fixed;top:72px;right:18px;z-index:2147483646;pointer-events:none;background:rgba(14,32,22,.88);color:#fff;font:600 14px/1 system-ui,sans-serif;padding:8px 12px;border-radius:8px;display:none;letter-spacing:.02em}'
    + '#dv-cur{position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(240,120,40,.45);border:2px solid rgba(200,80,20,.9);left:-50px;top:-50px;transition:transform .12s}'
    + '#dv-cur.down{transform:scale(.6);background:rgba(240,120,40,.8)}'
  const mount = () => {
    if (document.getElementById('dv-cap')) return
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st)
    for (const id of ['dv-cap', 'dv-step', 'dv-cur']) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d) }
    const c = document.getElementById('dv-cur')
    const pos = sessionStorage.getItem('dv-pos'); if (pos) { const [x, y] = pos.split(','); c.style.left = x + 'px'; c.style.top = y + 'px' }
    addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; sessionStorage.setItem('dv-pos', e.clientX + ',' + e.clientY) }, true)
    addEventListener('mousedown', () => c.classList.add('down'), true)
    addEventListener('mouseup', () => c.classList.remove('down'), true)
    const paint = () => {
      const cap = document.getElementById('dv-cap'), step = document.getElementById('dv-step'); if (!cap) return
      const t = sessionStorage.getItem('dv-cap') || '', s = sessionStorage.getItem('dv-step') || ''
      if (cap.dataset.t !== t) { cap.dataset.t = t; cap.innerHTML = t; cap.style.display = t ? 'block' : 'none' }
      if (step.dataset.t !== s) { step.dataset.t = s; step.textContent = s; step.style.display = s ? 'block' : 'none' }
    }
    paint(); setInterval(paint, 100)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount()
})()`

const browser = await chromium.launch()
if (SHARE) {
  const prep = await browser.newContext()
  await prep.request.post(B + '/api/auth/login', { data: { email: 'farmer1@gmail.com', password: '12345678' } })
  const html = await (await prep.request.get(B + '/scan')).text()
  const gazipur = (html.match(/<option value="([^"]+)">Gazipur plot \(demo\)<\/option>/) ?? [])[1]
  if (!gazipur) throw new Error('no Gazipur demo plot: is this the seeded demo copy?')
  const r = await prep.request.post(B + '/api/scans', { headers: { origin: B }, timeout: 90000, multipart: { farmId: gazipur, consentShare: 'on', image: { name: 'leaf.jpg', mimeType: 'image/jpeg', buffer: readFileSync('public/demo_biotic_leaf.jpg') } } })
  console.log('shared Gazipur scan for the officer:', r.status())
  await prep.close()
}
mkdirSync(TMP, { recursive: true })
const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: TMP, size: { width: W, height: H } } })
await ctx.addInitScript(INIT)
const page = await ctx.newPage()
const t0 = Date.now()
const marks = []
const mark = (name) => marks.push([name, (Date.now() - t0) / 1000])
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a)
page.on('dialog', (d) => d.accept())

const wait = (ms) => page.waitForTimeout(ms)
const caption = async (html, step) => {
  await page.evaluate(([h, s]) => { sessionStorage.setItem('dv-cap', h); if (s !== undefined) sessionStorage.setItem('dv-step', s) }, [html, step]).catch(() => {})
}
const go = async (path) => { await page.goto(B + path); await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {}) }
const login = async (email) => {
  await ctx.clearCookies()
  const r = await ctx.request.post(B + '/api/auth/login', { data: { email, password: '12345678' } })
  if (r.status() !== 200) throw new Error('login ' + email + ' ' + r.status())
}
// Smooth scroll so the element's top sits under the sticky header.
const scrollTo = async (loc, ms = 1300, offset = 84) => {
  try {
    await loc.first().evaluate((el, off) => { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: 'smooth' }) }, offset)
    await wait(ms)
  } catch (e) { log('scroll failed', String(e.message).split('\n')[0]) }
}
const scrollBy = async (px, ms = 1200) => { await page.evaluate((y) => window.scrollBy({ top: y, behavior: 'smooth' }), px); await wait(ms) }
const moveTo = async (loc) => {
  const el = loc.first(); await el.scrollIntoViewIfNeeded().catch(() => {})
  const b = await el.boundingBox(); if (!b) return
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 }); await wait(250)
}
const click = async (loc) => { await moveTo(loc); await loc.first().click() }
const card = async (html, ms) => {
  await page.evaluate((h) => {
    const d = document.createElement('div'); d.id = 'dv-card'
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0e2016;color:#fff;display:grid;place-items:center;font-family:system-ui,-apple-system,sans-serif;text-align:center'
    d.innerHTML = h; document.body.appendChild(d)
  }, html)
  await wait(ms)
  await page.evaluate(() => document.getElementById('dv-card')?.remove())
}
const scene = async (name, fn) => { mark(name); log('scene', name); try { await fn() } catch (e) { log('SCENE ERROR', name, String(e.message).split('\n')[0]) } }

let scanUrl

await scene('title', async () => {
  await go('/')
  await card(`<div style="max-width:900px"><div style="font-size:18px;letter-spacing:.18em;color:#b8e0a0;margin-bottom:18px">AETHERMIND 2026 · TEAM GREEN HYDRA</div>
    <div style="font-size:64px;font-weight:700;margin-bottom:18px">AgroSentinel</div>
    <div style="font-size:30px;line-height:1.35">Is the rice crop sick from disease, from smoke,<br>or from heavy metals? And should the farmer spray?</div>
    <div style="font-size:18px;margin-top:34px;color:#cfd8d2">A walkthrough of the working app · recorded ${new Date().toISOString().slice(0, 10)}</div></div>`, 5500)
})

await scene('home', async () => {
  await caption('Smoke from brick kilns and polluted water can look like crop disease. A farmer who reads it as disease <b>buys a spray that cannot help.</b>', '1 · The problem')
  await wait(4500)
  await scrollTo(page.getByText('Six clues, and which cause each one points to'), 1500)
  await caption('A photo alone cannot settle it. AgroSentinel adds <b>wind, nearby kilns and factories, water and weather</b> to the photo.')
  await wait(4000)
})

await scene('demo', async () => {
  await go('/demo')
  await caption('A sample case with scripted inputs, judged by <b>the same rules as a real scan</b>. Works without internet.', '2 · How it decides')
  await wait(4500)
  await scrollTo(page.locator('[aria-label^="Why this result"]'), 1400)
  await caption('<b>Why?</b> Every signal that moved each score, and which safety rules fired. The AI is one input, not the judge.')
  await wait(5500)
  await scrollTo(page.locator('[aria-label^="Second opinion"]'), 1300)
  await caption('A <b>second opinion</b> by odds, shown beside the verdict. It never changes the verdict.')
  await wait(4500)
  await scrollTo(page.locator('[aria-label^="Wind replay"]'), 1300)
  await caption('<b>Wind replay:</b> a published plume model checks, hour by hour, whether kiln smoke reached the field. Not the AI.')
  await click(page.getByRole('button', { name: 'Play' }))
  await wait(6500)
})

await scene('scan', async () => {
  await login('farmer1@gmail.com')
  await go('/scan')
  await caption('<b>A live scan.</b> Signed in as the demo farmer: pick the plot, take a photo of the leaf.', '3 · Live scan')
  const nar = await page.locator('select[name=farmId] option', { hasText: 'Narayanganj' }).getAttribute('value')
  await moveTo(page.locator('select[name=farmId]'))
  await page.locator('select[name=farmId]').selectOption(nar)
  await wait(900)
  await page.setInputFiles('input[type=file]', 'public/demo_abiotic_leaf.jpg')
  await wait(1200)
  await caption('The photo model only reports what it sees. <b>Our code</b> weighs it with this week\'s real wind and the mapped sources.')
  mark('wait-start')
  await Promise.all([page.waitForURL(/\/scan\/[^/]+$/, { timeout: 90000 }), click(page.locator('form button.btn-primary'))])
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  mark('wait-end')
  scanUrl = page.url()
  const text = await page.locator('main').innerText()
  log('verdict', /Do not spray/.test(text) ? 'do-not-spray' : /Not sure/.test(text) ? 'not-sure' : 'other')
  if (/Do not spray/.test(text)) await caption('On the Narayanganj plot this week: <b>chemical or smoke injury, do not spray.</b> A fungicide would not cure it.')
  else if (/Not sure/.test(text)) await caption('This week the evidence is not strong enough, so the app says <b>"not sure"</b> instead of guessing, and sends the farmer to an officer.')
  else await caption('The verdict, with the evidence for each cause.')
  await scrollBy(330, 1300)
  await wait(5500)
  await scrollTo(page.getByText('How this result was made'), 1300)
  await caption('<b>How this result was made:</b> each step, what it used and how long it took.')
  await wait(5000)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await wait(900)
  await Promise.all([page.waitForEvent('load'), click(page.getByRole('button', { name: 'বাংলায় দেখুন' }))])
  await caption('One tap: <b>the whole result, with its reasons, in Bangla.</b> The farmer can also have it read aloud.')
  await wait(3500)
  await scrollBy(420, 1500)
  await wait(2500)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await wait(700)
  await Promise.all([page.waitForEvent('load'), click(page.getByRole('button', { name: 'View in English' }))])
})

await scene('dashboard', async () => {
  await go('/dashboard')
  const nplot = page.getByText('Narayanganj plot (demo)', { exact: true }).first()
  await Promise.all([page.waitForLoadState('load'), click(nplot)]); await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  await caption('The farmer\'s dashboard: weather, <b>smoke exposure over the past 7 days</b>, and a short question box.', '4 · Farmer dashboard')
  await wait(3500)
  await scrollTo(page.getByText('Risk indicator for this plot'), 1300)
  await caption('A <b>risk indicator</b> for this plot. It shows each part, and what it could not check. An indicator, not a measurement.')
  await wait(5000)
  await scrollTo(page.getByText('Around this plot, right now'), 1300)
  await click(page.getByRole('button', { name: 'Satellite' }))
  await caption('<b>This hour\'s wind</b> over kilns and factories mapped in OpenStreetMap.')
  await wait(5000)
  await scrollTo(page.getByText('Spray weather, next 48 hours'), 1300)
  await caption('<b>When spraying is safe</b> in the next 48 hours: wind, rain, time since the last spray, and pollution evidence.')
  await wait(5000)
  await scrollTo(page.getByText('Plan for this plot'), 1300)
  await caption('A <b>plan for this plot</b>: what to test or watch, with the research each item rests on.')
  await wait(5000)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await wait(900)
  const before = (await page.locator('main').innerText()).length
  await moveTo(page.locator('#ask'))
  await page.locator('#ask').pressSequentially('ইটভাটার ধোঁয়ায় কি ধানের ক্ষতি হয়?', { delay: 45 })
  await caption('<b>Ask in Bangla.</b> The assistant reads this plot through our tools, names its source, and refuses to give pesticide doses.')
  await click(page.getByRole('button', { name: 'Go' }))
  for (let i = 0; i < 50; i++) { await wait(500); if ((await page.locator('main').innerText()).length > before + 120) break }
  await wait(5500)
})

await scene('officer', async () => {
  await login('officer1@gmail.com')
  await go('/officer')
  await caption('The <b>agriculture officer</b> labels a shared scan <b>before</b> seeing what the app said.', '5 · Blind check by an officer')
  await wait(4000)
  await click(page.getByRole('button', { name: "Can't tell" }))
  await caption('Only after the label is saved does the app\'s answer appear. Blind labels are how <b>field accuracy will be measured.</b>')
  await wait(5500)
})

await scene('dealer', async () => {
  await login('dealer1@gmail.com')
  await go('/dealer')
  await caption('<b>Who pays:</b> dealers see what is damaging crops nearby. The farmer uses the app free. <b>This area data is synthetic</b>, and labelled so.', '6 · Partners')
  await wait(5000)
  await scrollTo(page.getByText('Clusters this week'), 1300)
  await wait(3000)
  await go('/data')
  await caption('NGOs, government and insurers pull an <b>anonymised feed</b>: plot codes, no names or places, and every pull is logged.')
  await wait(4500)
  await scrollTo(page.getByText('Insurers: an example trigger'), 1300)
  await caption('An insurer example, marked <b>"an example, not an insurance policy."</b> Crop loss is sent empty, with the reason.')
  await wait(5500)
})

await scene('evaluate', async () => {
  await go('/evaluate')
  await caption('<b>We measured ourselves.</b> Naming the disease from a photo is not reliable yet, so the app does not name diseases.', '7 · What we measured')
  await wait(5500)
  await scrollTo(page.getByText('What each kind of evidence changes'), 1300)
  await caption('On 18 scenarios we wrote (synthetic): <b>photo alone 5 right, all the evidence 11</b>, and no smoke or metal case called disease.')
  await wait(6500)
  await scrollTo(page.getByText('What one scan costs us'), 1300)
  await caption('Measured cost of the photo model: <b>about USD 0.001 (BDT 0.11) per scan.</b>')
  await wait(4500)
})

await scene('research', async () => {
  await go('/research')
  await scrollTo(page.getByText('Heavy-metal score calculator'), 1600)
  await caption('Anyone can check the rules: this calculator runs <b>the same code a real scan uses.</b> A photo cannot show heavy metals, so it counts warning signs.', '8 · Open rules')
  const sel = page.locator('section[aria-labelledby=calc] select')
  await moveTo(sel.nth(0)); await sel.nth(0).selectOption('high'); await wait(1500)
  await moveTo(sel.nth(1)); await sel.nth(1).selectOption('over'); await wait(4500)
})

await scene('letter', async () => {
  await login('farmer1@gmail.com')
  await page.goto(scanUrl ?? B + '/dashboard'); await page.waitForLoadState('networkidle').catch(() => {})
  const link = page.getByRole('link', { name: /Complaint letter/ })
  if (await link.count()) {
    await caption('For a pollution result: a <b>Bangla letter to the Department of Environment</b>, filled from the scan record.', '9 · Evidence for the farmer')
    await click(link); await page.waitForLoadState('networkidle').catch(() => {})
    await wait(3000)
    await caption('The farmer signs and submits it; <b>the app sends nothing.</b> It says plainly that this is screening, not a laboratory result.')
    await scrollBy(380, 1500); await wait(3500)
  }
  const id = scanUrl?.split('/scan/')[1]
  if (id) {
    // The letter shows the report's verify link; without a letter, make the report and read it from there.
    const findHash = async () => ((await page.locator('main').innerText().catch(() => '')).match(/verify\/([a-f0-9]{64})/) ?? [])[1]
    let hash = await findHash()
    if (!hash) {
      await ctx.request.get(`${B}/api/scans/${id}/report`)
      await page.goto(`${scanUrl}/complaint`); await page.waitForLoadState('networkidle').catch(() => {})
      hash = await findHash()
    }
    if (hash) {
      await go(`/verify/${hash}`)
      await caption('Every evidence report carries a QR code. <b>Anyone can check it against the stored record.</b>', '9 · Evidence for the farmer')
      await wait(5000)
    }
  }
})

await scene('end', async () => {
  await caption('', '')
  await card(`<div style="max-width:980px;text-align:left">
    <div style="font-size:46px;font-weight:700;margin-bottom:26px">AgroSentinel</div>
    <div style="font-size:24px;line-height:1.6">
    ✓ Tells disease, smoke or chemical injury and heavy-metal risk apart, and says <b>"not sure"</b> when the evidence is weak<br>
    ✓ Tells the farmer <b>when not to spray</b>, in Bangla<br>
    ✓ Free for farmers · paid by dealers, NGOs and insurers<br>
    ✓ Measured cost: about USD 0.001 per scan</div>
    <div style="font-size:19px;line-height:1.55;margin-top:26px;color:#cfd8d2">Not yet measured: field accuracy for smoke and metal (officers' blind labels will measure it).<br>Area dashboard data in this video is synthetic. Factory sites come from OpenStreetMap.</div>
    <div style="font-size:19px;margin-top:26px;color:#b8e0a0">github.com/naimulRakib/agro-sentinel-lite · Team Green Hydra</div></div>`, 8000)
})

mark('end')
const video = page.video()
await ctx.close(); await browser.close()
const webm = await video.path()
try {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', webm, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-r', '25', '-movflags', '+faststart', '-an', `${OUT}/AgroSentinel-walkthrough.mp4`])
  console.log(`wrote ${OUT}/AgroSentinel-walkthrough.mp4`)
} catch {
  renameSync(webm, `${OUT}/AgroSentinel-walkthrough.webm`)
  console.log(`ffmpeg not found: wrote ${OUT}/AgroSentinel-walkthrough.webm`)
}
rmSync(TMP, { recursive: true, force: true })
console.log(marks.map(([n, t]) => `${n} ${t.toFixed(1)}s`).join(' · '))
