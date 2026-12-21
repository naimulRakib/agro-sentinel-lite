/**
 * Records a captioned, no-sound walkthrough video meant to be read aloud: the subtitles are a
 * first-person pitch script ("I'll show you...") for someone presenting live to narrate over, or
 * for judges to read straight off the screen if the presenter's voice is not picked up.
 *
 * Two cuts from one script:
 *   node scripts/record-pitch-video.mjs <address> --share --cut=3min   -> docs/video/AgroSentinel-pitch-3min.mp4
 *   node scripts/record-pitch-video.mjs <address> --share --cut=5min   -> docs/video/AgroSentinel-pitch-5min.mp4
 *
 * Point it at a demo copy, not the database you will present from (it writes one scan, one officer
 * label and one report). With --share it first adds one shared Gazipur scan so the officer has
 * something to label. Needs the demo seed and a GEMINI_API_KEY in that copy for a fresh photo
 * analysis (without one the scan still runs, abstaining). Not part of CI:
 *
 *   npm install --no-save playwright && npx playwright install chromium
 */
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'

const B = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const SHARE = process.argv.includes('--share')
const CUT = (process.argv.find((a) => a.startsWith('--cut='))?.split('=')[1]) === '3min' ? '3min' : '5min'
const OUT = 'docs/video'
const TMP = `${OUT}/.recording-${CUT}`
const W = 1280, H = 720

const INIT = `(() => {
  if (!/^http/.test(location.protocol)) return
  const css = '#dv-cap{position:fixed;left:0;right:0;bottom:0;z-index:2147483646;pointer-events:none;background:rgba(14,32,22,.92);color:#fff;font:500 22px/1.42 system-ui,-apple-system,sans-serif;padding:16px 52px 18px;display:none}'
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
      if (step.dataset.t !== s) { step.dataset.t = s; step.innerHTML = s; step.style.display = s ? 'block' : 'none' }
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
// Reading pace for a spoken sentence: ~2.3 words/s, plus a moment to land on screen.
const readMs = (html) => Math.max(3200, Math.round(html.replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean).length / 2.3 * 1000) + 900)
const caption = async (html, step) => {
  await page.evaluate(([h, s]) => { sessionStorage.setItem('dv-cap', h); if (s !== undefined) sessionStorage.setItem('dv-step', s) }, [html, step]).catch(() => {})
}
// Shows a line and holds it long enough to read it aloud, then moves on.
const say = async (html, step) => { await caption(html, step); await wait(readMs(html)) }
const go = async (path) => { await page.goto(B + path); await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {}) }
const login = async (email) => {
  await ctx.clearCookies()
  const r = await ctx.request.post(B + '/api/auth/login', { data: { email, password: '12345678' } })
  if (r.status() !== 200) throw new Error('login ' + email + ' ' + r.status())
}
// Smooth scroll so the element's top sits under the sticky header.
const scrollTo = async (loc, ms = 1200, offset = 84) => {
  try {
    await loc.first().evaluate((el, off) => { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: 'smooth' }) }, offset)
    await wait(ms)
  } catch (e) { log('scroll failed', String(e.message).split('\n')[0]) }
}
const scrollBy = async (px, ms = 1000) => { await page.evaluate((y) => window.scrollBy({ top: y, behavior: 'smooth' }), px); await wait(ms) }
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
const long = CUT === '5min'

let scanUrl

await scene('title', async () => {
  await go('/')
  const line = long
    ? `This is <b>AgroSentinel</b>. Give me five minutes, and I&rsquo;ll show you how it tells crop disease apart from smoke and chemical damage, and tells a farmer when not to spray.`
    : `This is <b>AgroSentinel</b>. In three minutes I&rsquo;ll show you the core of it: telling disease apart from pollution damage, live.`
  await card(`<div style="max-width:900px"><div style="font-size:18px;letter-spacing:.18em;color:#b8e0a0;margin-bottom:18px">AETHERMIND 2026 &middot; TEAM GREEN HYDRA</div>
    <div style="font-size:64px;font-weight:700;margin-bottom:22px">AgroSentinel</div>
    <div style="font-size:28px;line-height:1.45">&ldquo;Hi &mdash; I&rsquo;m from Team Green Hydra. ${line}&rdquo;</div>
    <div style="font-size:17px;margin-top:30px;color:#cfd8d2">Recorded ${new Date().toISOString().slice(0, 10)} from the running app</div></div>`, readMs(line) + 2200)
})

await scene('home', async () => {
  await say(`Here&rsquo;s the problem we&rsquo;re solving. Near a brick kiln, smoke can burn a rice leaf&rsquo;s tips, and that damage looks exactly like disease. A farmer who reads it as disease buys a spray &mdash; but that spray can&rsquo;t fix smoke damage. They&rsquo;ve lost money, and nobody&rsquo;s recorded the pollution.`, '1 &middot; The problem')
  await scrollTo(page.getByText('Six clues, and which cause each one points to'), 1200)
  await say(`A photo alone can&rsquo;t tell those apart. So on top of the photo, AgroSentinel adds this week&rsquo;s <b>wind, the nearby kilns and factories, and the water and weather.</b>`)
})

await scene('demo', async () => {
  await go('/demo')
  await say(`Let me show you how it actually decides. This is a <b>sample case</b>, judged by the exact same rules a real scan uses &mdash; so it even works with no internet.`, '2 &middot; How it decides')
  await scrollTo(page.locator('[aria-label^="Why this result"]'), 1200)
  await say(`Here&rsquo;s the &ldquo;why&rdquo; panel: <b>every signal that moved the score</b>, and which safety rule fired. Notice &mdash; the AI isn&rsquo;t the judge here, it&rsquo;s just one input.`)
  if (long) {
    await scrollTo(page.locator('[aria-label^="Second opinion"]'), 1100)
    await say(`And beside it, a <b>second opinion</b> by the plain odds. It&rsquo;s shown for comparison &mdash; it never changes the verdict.`)
  }
  await scrollTo(page.locator('[aria-label^="Wind replay"]'), 1100)
  await click(page.getByRole('button', { name: 'Play' }))
  await say(`And this is the <b>wind replay</b>: a published plume model, checking hour by hour whether kiln smoke actually reached this field. That part&rsquo;s not the AI either &mdash; that&rsquo;s our own code.`)
})

await scene('scan', async () => {
  await login('farmer1@gmail.com')
  await go('/scan')
  await say(`Now a <b>live scan</b>. I&rsquo;m signed in as a demo farmer &mdash; I&rsquo;ll pick this plot, and upload a photo of the leaf.`, '3 &middot; Live scan')
  const nar = await page.locator('select[name=farmId] option', { hasText: 'Narayanganj' }).getAttribute('value')
  await moveTo(page.locator('select[name=farmId]'))
  await page.locator('select[name=farmId]').selectOption(nar)
  await wait(700)
  await page.setInputFiles('input[type=file]', 'public/demo_abiotic_leaf.jpg')
  await wait(900)
  await say(`The photo model only reports <b>what it sees</b> in the picture. Our own code is what weighs that against this week&rsquo;s real wind and the mapped sources.`)
  mark('wait-start')
  await Promise.all([page.waitForURL(/\/scan\/[^/]+$/, { timeout: 100000 }).catch(() => {}), click(page.locator('form button.btn-primary'))])
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  mark('wait-end')
  scanUrl = page.url()
  const text = /\/scan\/[^/]+$/.test(scanUrl) ? await page.locator('main').innerText() : ''
  const verdict = /Do not spray/.test(text) ? 'do-not-spray' : /Not sure/.test(text) ? 'not-sure' : 'other'
  log('verdict', verdict)
  if (verdict === 'do-not-spray') await say(`On this plot, this week, it&rsquo;s come back as <b>chemical or smoke injury &mdash; do not spray.</b> A fungicide wouldn&rsquo;t have touched it.`)
  else if (verdict === 'not-sure') await say(`This week the evidence isn&rsquo;t strong enough, so instead of guessing, it says <b>&ldquo;not sure,&rdquo;</b> and sends the farmer to an officer.`)
  else await say(`And here&rsquo;s the verdict, with the evidence weighed for each cause.`)
  await scrollBy(300, 1100)
  if (long) {
    await scrollTo(page.getByText('How this result was made'), 1100)
    await say(`<b>How this result was made:</b> each step it took, what it used, and how long it took.`)
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await wait(700)
  await Promise.all([page.waitForEvent('load', { timeout: 20000 }).catch(() => {}), click(page.getByRole('button', { name: 'বাংলায় দেখুন' }))])
  await say(`And one tap: <b>the whole result, with its reasons, in Bangla</b> &mdash; because that&rsquo;s who actually needs to read it.`)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await wait(500)
  await Promise.all([page.waitForEvent('load', { timeout: 20000 }).catch(() => {}), click(page.getByRole('button', { name: 'View in English' }))])
})

if (long) {
  await scene('dashboard', async () => {
    await go('/dashboard')
    const nplot = page.getByText('Narayanganj plot (demo)', { exact: true }).first()
    await Promise.all([page.waitForLoadState('load', { timeout: 20000 }).catch(() => {}), click(nplot)]); await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
    await say(`This is the farmer&rsquo;s own <b>dashboard</b>: weather, a week of smoke exposure, and a plain-language risk indicator. Not a lab measurement &mdash; just what to check next.`, '4 &middot; Farmer dashboard')
    await scrollTo(page.getByText('Spray weather, next 48 hours'), 1100)
    await say(`And <b>when spraying is safe</b> in the next 48 hours: wind, rain, time since the last spray, and whatever pollution evidence is on this plot.`)
  })
}

await scene('officer', async () => {
  await login('officer1@gmail.com')
  await go('/officer')
  await say(long
    ? `Here&rsquo;s something I&rsquo;m proud of. The <b>agriculture officer labels a shared scan blind</b>, before they ever see what the app said.`
    : `The <b>officer labels a scan blind</b>, before seeing the app&rsquo;s answer.`,
  long ? '5 &middot; Blind check by an officer' : '4 &middot; A blind check')
  await click(page.getByRole('button', { name: "Can't tell" }))
  await say(`Only after the label is saved does the app&rsquo;s answer appear. That&rsquo;s how <b>real field accuracy gets measured</b> &mdash; honestly.`)
})

if (long) {
  await scene('dealer', async () => {
    await login('dealer1@gmail.com')
    await go('/dealer')
    await say(`So who pays for this? <b>Farmers use it free</b> &mdash; that&rsquo;s how we get scans in the first place. Dealers, NGOs and insurers pay for what those scans reveal. This area data is <b>synthetic</b>, and it&rsquo;s labelled so on screen.`, '6 &middot; Partners')
    await scrollTo(page.getByText('Clusters this week'), 1100)
  })

  await scene('evaluate', async () => {
    await go('/evaluate')
    await say(`And I want to be upfront about what&rsquo;s measured and what isn&rsquo;t. <b>Naming a disease from a photo alone isn&rsquo;t reliable yet</b>, so the app doesn&rsquo;t do that.`, '7 &middot; What we measured')
    await scrollTo(page.getByText('What each kind of evidence changes'), 1100)
    await say(`What we did measure: take away the extra evidence, and right answers on our <b>18 written test scenarios drop from 11 to 5.</b>`)
  })
}

await scene('end', async () => {
  await caption('', '')
  const bullets = long
    ? `&#10003; Tells disease, smoke or chemical injury and heavy-metal risk apart, and says &ldquo;not sure&rdquo; when the evidence is weak<br>
       &#10003; Tells the farmer <b>when not to spray</b>, in Bangla<br>
       &#10003; Free for farmers &middot; paid by dealers, NGOs and insurers`
    : `&#10003; Tells disease apart from smoke, chemical injury and heavy-metal risk<br>
       &#10003; Tells the farmer <b>when not to spray</b>, in Bangla<br>
       &#10003; Officers label scans blind, so field accuracy gets measured honestly`
  const closing = long
    ? `That&rsquo;s AgroSentinel &mdash; disease, smoke and heavy-metal risk told apart, a clear answer on when not to spray, and field accuracy measured honestly. Thanks for watching.`
    : `That&rsquo;s AgroSentinel &mdash; disease told apart from pollution, with a clear answer on when not to spray. Thanks for watching.`
  await card(`<div style="max-width:980px;text-align:left">
    <div style="font-size:46px;font-weight:700;margin-bottom:26px">AgroSentinel</div>
    <div style="font-size:22px;line-height:1.6">${bullets}</div>
    <div style="font-size:19px;line-height:1.55;margin-top:28px;color:#e8f0e4;font-style:italic">&ldquo;${closing}&rdquo;</div>
    <div style="font-size:18px;margin-top:26px;color:#b8e0a0">github.com/naimulRakib/agro-sentinel-lite &middot; Team Green Hydra</div></div>`, readMs(closing) + 4200)
})

mark('end')
const video = page.video()
await ctx.close(); await browser.close()
const webm = await video.path()
const outFile = `${OUT}/AgroSentinel-pitch-${CUT}.mp4`
try {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', webm, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-r', '25', '-movflags', '+faststart', '-an', outFile])
  console.log(`wrote ${outFile}`)
} catch {
  renameSync(webm, `${OUT}/AgroSentinel-pitch-${CUT}.webm`)
  console.log(`ffmpeg not found: wrote ${OUT}/AgroSentinel-pitch-${CUT}.webm`)
}
rmSync(TMP, { recursive: true, force: true })
console.log(marks.map(([n, t]) => `${n} ${t.toFixed(1)}s`).join(' · '))
