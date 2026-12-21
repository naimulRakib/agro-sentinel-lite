/**
 * Builds docs/AgroSentinel-pitch.pptx: the Demo Day deck. Slides 1 to 13 are the opening, the
 * live-demo map and the 5-minute pitch; the appendix holds screenshots as a demo backup.
 * Numbers on the evidence and cost slides are read from data/ablation.json and data/cost.json;
 * screenshots from docs/screenshots. Speaker notes carry the pitch script (docs/PITCH_SCRIPT.md).
 *
 *   npm install --no-save pptxgenjs && node docs/deck/build.js
 *
 * pptxgenjs is not a project dependency. Charts are drawn with shapes because Keynote shows
 * imported native charts as blank.
 */
const fs = require('fs')
const path = require('path')
const pptxgen = require('pptxgenjs')
const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }))

const ROOT = path.resolve(__dirname, '../..') + '/'
const SHOTS = ROOT + 'docs/screenshots/'
const OUT = ROOT + 'docs/AgroSentinel-pitch.pptx'
const REPO_URL = 'https://github.com/naimulRakib/agro-sentinel-lite'

// Numbers on the slides come from the generated result files, never typed in.
const ABL = require(ROOT + 'data/ablation.json')
const COST = require(ROOT + 'data/cost.json')
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
const costIn = avg(COST.calls.map((c) => c.tokensIn)), costOut = avg(COST.calls.map((c) => c.tokensOut))
const costUsd = (costIn * 0.3 + costOut * 2.5) / 1e6 // Gemini Flash-Lite list price, as in lib/engine/cost.ts
const BDT_PER_USD = 120
const costSec = avg(COST.calls.map((c) => c.ms)) / 1000
const secRange = [Math.min(...COST.calls.map((c) => c.ms)), Math.max(...COST.calls.map((c) => c.ms))].map((ms) => Math.round(ms / 1000))
const v = (id) => ABL.variants.find((x) => x.id === id)
const full = v('full'), photo = v('photo')
const notSure = full.total - full.answered
const money = (usd) => (usd >= 100 ? `$${Math.round(usd).toLocaleString('en-US')}` : `$${usd.toFixed(usd < 1 ? 2 : 0)}`)
// height / width of a JPEG, read from its SOF marker
const ratio = (file) => { const b = fs.readFileSync(file); for (let i = 2; i < b.length;) { const m = b[i + 1], len = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) return b.readUInt16BE(i + 5) / b.readUInt16BE(i + 7); i += 2 + len } }

// Palette from the app (app/globals.css): deep field green, paper white, kiln orange.
const THEME = {
  name: 'AgroSentinel',
  colors: { dk1: '1F2A24', lt1: 'FFFFFF', dk2: '1D3B29', lt2: 'EEF3EF', accent1: '1D3B29', accent2: 'D9731A', accent3: '2F6B45', accent4: 'A0522D', accent5: '5B4B8A', accent6: '5B6B62', hlink: '1F6B8F', folHlink: '5B4B8A' },
}
const DARK = '1D3B29', DARK2 = '2B5039', PAPER = 'FFFFFF', INK = '1F2A24', MUTED = '5B6B62', SOFT = 'EEF3EF', LINE = 'D5E0D8', ACCENT = 'D9731A', GOLD = 'F2C48D', ONDARK = 'DCE6DF', CHEM = 'A0522D', METAL = '5B4B8A', BIO = '2F6B45'
const F = 'Calibri'

const pres = new pptxgen()
pres.layout = 'LAYOUT_16x9' // 10 x 5.625 in
pres.title = 'AgroSentinel: Demo Day pitch'
pres.author = 'Team Green Hydra'
pres.theme = { headFontFace: F, bodyFontFace: F }

const titlePh = (color) => ({ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.32, w: 8.8, h: 0.85, fontFace: F, fontSize: 28, bold: true, color, align: 'left', valign: 'top', margin: 0 }, text: '' } })
const num = (color) => ({ x: 9.15, y: 5.22, w: 0.5, h: 0.25, fontFace: F, fontSize: 9, color, align: 'right' })
pres.defineSlideMaster({ title: 'Cover', background: { color: DARK } })
pres.defineSlideMaster({ title: 'Light', background: { color: PAPER }, objects: [titlePh(DARK)], slideNumber: num(MUTED) })
pres.defineSlideMaster({ title: 'Tint', background: { color: SOFT }, objects: [titlePh(DARK)], slideNumber: num(MUTED) })
pres.defineSlideMaster({ title: 'Dark', background: { color: DARK }, objects: [titlePh(PAPER)], slideNumber: num('AFC2B6') })

let section = ''
const slide = (masterName, title) => {
  const s = pres.addSlide({ masterName, sectionTitle: section })
  if (title) s.addText(title, { placeholder: 'title' })
  return s
}
const text = (s, t, o) => s.addText(t, { fontFace: F, color: INK, margin: 0, valign: 'top', isTextBox: true, ...o })
const box = (s, x, y, w, h, fill, line = fill, r = 0.1) => s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: r, fill: { color: fill }, line: { color: line, width: line === fill ? 0 : 1 } })
const source = (s, t, dark = false) => text(s, t, { x: 0.6, y: 5.12, w: 8.4, h: 0.3, fontSize: 10, color: dark ? 'C9D6CD' : MUTED })
const dot = (s, x, y, d, label, fill = ACCENT, size = 16) => {
  s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill, width: 0 } })
  text(s, label, { x, y, w: d, h: d, fontSize: size, bold: true, color: PAPER, align: 'center', valign: 'middle' })
}
const arrow = (s, x, y, w, h, color = MUTED) => s.addShape(pres.ShapeType.line, { x, y, w, h, line: { color, width: 1.5, endArrowType: 'triangle' } })
const stat = (s, x, y, w, h, big, label, dark = false) => {
  box(s, x, y, w, h, dark ? DARK2 : SOFT)
  text(s, big, { x: x + 0.2, y: y + 0.18, w: w - 0.4, h: 0.75, fontSize: 36, bold: true, color: ACCENT, valign: 'middle' })
  text(s, label, { x: x + 0.2, y: y + 0.98, w: w - 0.4, h: h - 1.1, fontSize: 14, color: dark ? PAPER : INK })
}
const shot = (s, file, x, y, h, alt) => { const w = h / ratio(SHOTS + file); s.addImage({ path: SHOTS + file, x, y, w, h, altText: alt }); return w }

async function build() {
  const qr = await require(ROOT + 'node_modules/qrcode').toDataURL(REPO_URL, { margin: 1, width: 600, color: { dark: '#1D3B29', light: '#FFFFFF' } })

  // ───────── Opening ─────────
  section = 'Opening'; pres.addSection({ title: section })
  let s = slide('Cover')
  s.addImage({ path: ROOT + 'public/hero-leaf.jpg', x: 5.6, y: 0, w: 4.4, h: 5.625, sizing: { type: 'cover', w: 4.4, h: 5.625 }, altText: 'Illustration: a rice plant in front of factory chimneys' })
  text(s, 'AI-generated illustration', { x: 5.75, y: 5.25, w: 4.1, h: 0.25, fontSize: 10, color: PAPER })
  text(s, 'AgroSentinel', { x: 0.6, y: 1.15, w: 4.8, h: 0.95, fontSize: 50, bold: true, color: PAPER })
  text(s, 'Before you spray, know why the leaf is damaged', { x: 0.6, y: 2.15, w: 4.8, h: 1.0, fontSize: 24, color: GOLD })
  text(s, 'Disease, smoke or heavy metal? A decision tool for rice farmers near Bangladesh\u2019s brick kilns and factories.', { x: 0.6, y: 3.25, w: 4.6, h: 0.9, fontSize: 15, color: ONDARK })
  text(s, 'Team Green Hydra  \u00b7  Aethermind 2026  \u00b7  Agro', { x: 0.6, y: 4.85, w: 4.8, h: 0.3, fontSize: 12, color: 'AFC2B6' })
  s.addNotes('Opening, 10 seconds: "We are Team Green Hydra. AgroSentinel tells a rice farmer whether a damaged leaf is disease, smoke or heavy metal, and when spraying will not help. Let us show you the working app first." Then move to the demo map and switch to the browser.')

  section = 'Live demo'; pres.addSection({ title: section })
  s = slide('Light', 'What you will see in the live demo')
  const demo = [
    ['A sample kiln case', '"Do not spray", with every reason and the safety rules that fired'],
    ['Wind replay', '7 days of wind through a published plume model, over mapped kilns'],
    ['A live scan', 'A leaf photo on a real plot \u2014 or switch between 3 sample results, no upload needed'],
    ['The farmer\u2019s dashboard', 'Risk indicator, spray weather, assistant answering in Bangla'],
    ['A blind check', 'The officer labels a scan blind; anyone can practice the same move on /demo'],
    ['Partners', 'Dealer area view (synthetic data) and the anonymised partner feed'],
    ['What we measured', 'Accuracy, the evidence test and cost; the open scoring rules'],
    ['Evidence for the farmer', 'A Bangla complaint letter and a report anyone can verify'],
  ]
  demo.forEach(([h, t], i) => {
    const col = i < 4 ? 0 : 1, row = i % 4, x = 0.6 + col * 4.5, y = 1.35 + row * 0.9
    dot(s, x, y + 0.05, 0.5, String(i + 1))
    text(s, h, { x: x + 0.7, y, w: 3.6, h: 0.32, fontSize: 16, bold: true, color: DARK })
    text(s, t, { x: x + 0.7, y: y + 0.33, w: 3.6, h: 0.5, fontSize: 13, color: INK })
  })
  source(s, 'Backup if the live demo fails: the scripted cases at /demo work offline; a 3-minute recorded walkthrough is in docs/video; appendix slides show the main screens.')
  s.addNotes('Leave this slide up while the demo laptop is connected. The step-by-step demo script with timings is docs/DEMO_SCRIPT.md. If the venue internet fails: /demo needs none, and the recorded walkthrough is docs/video/AgroSentinel-walkthrough.mp4. New since yesterday: /scan now has 3 switchable sample results above the upload form (disease, chemical burn, not sure), each reporting a heavy-metal status; and both /demo and that switcher let anyone pick a finding blind first, the same move an officer makes, before seeing what the app said.')

  // ───────── Pitch ─────────
  section = 'Pitch'; pres.addSection({ title: section })
  s = slide('Light', 'Smoke damage looks like disease, so farmers spray')
  const chain = [['Leaf tips burn', 'Smoke from a kiln upwind, or dirty canal water'], ['Looks like disease', 'Same yellow, burnt tips a fungus can cause'], ['Farmer buys a spray', 'Fungicide or pesticide, on a dealer\u2019s advice'], ['It cannot help', 'Money spent, more chemicals, pollution unreported']]
  chain.forEach(([h, t], i) => {
    const x = 0.6 + i * 2.25, last = i === chain.length - 1
    box(s, x, 1.45, 2.0, 1.75, last ? DARK : SOFT)
    text(s, h, { x: x + 0.15, y: 1.6, w: 1.7, h: 0.6, fontSize: 16, bold: true, color: last ? GOLD : DARK })
    text(s, t, { x: x + 0.15, y: 2.2, w: 1.7, h: 0.95, fontSize: 13, color: last ? PAPER : INK })
    if (!last) arrow(s, x + 2.02, 2.32, 0.2, 0)
  })
  stat(s, 0.6, 3.5, 2.6, 1.45, '9,187', 'brick kilns studied with satellite data, 2002\u20132024')
  text(s, 'Near kilns, vegetation health kept falling: about 1% a year for each marginal increase in kiln presence. This measures vegetation, not a rice yield loss.', { x: 3.45, y: 3.6, w: 5.95, h: 0.9, fontSize: 15 })
  text(s, 'How often farmers make this mistake has not been measured, so we quote no percentage.', { x: 3.45, y: 4.45, w: 5.95, h: 0.5, fontSize: 13, italic: true, color: MUTED })
  source(s, 'Source: Mahzab, Bakhtiar, Mattsson, Anowar (2025), Effects of brick kiln industry on agricultural productivity, IFPRI discussion paper (abstract).')
  s.addNotes('0:00\u20130:35. "A rice farmer near a brick kiln sees burnt, yellow leaf tips. It looks like disease, so they buy a fungicide and spray. But if the damage came from kiln smoke or dirty canal water, that spray cannot help: the farmer loses money, adds chemicals to the field, and nobody records the pollution. An IFPRI study of more than nine thousand kilns found vegetation health falling near them, year after year."\n\nDo not say the study measured rice yield. Do not quote a misdiagnosis percentage.')

  s = slide('Light', 'Who it is for: 16.9 million small farm holdings')
  stat(s, 0.6, 1.4, 2.8, 1.95, '16.9M', 'agricultural holdings in Bangladesh')
  stat(s, 3.6, 1.4, 2.8, 1.95, '92%', 'of them are 0.02 to 1.01 hectares (15.5 million holdings)')
  stat(s, 6.6, 1.4, 2.8, 1.95, '14.1M', 'holdings grow Aman rice; 13.5 million grow Boro')
  box(s, 0.6, 3.6, 8.8, 1.3, DARK)
  text(s, 'Where we start', { x: 0.85, y: 3.75, w: 2.2, h: 0.4, fontSize: 16, bold: true, color: GOLD })
  text(s, 'Rice plots near brick kilns and factories in Savar, Gazipur and Narayanganj, the industrial belt around Dhaka. Reached through input dealers and agriculture officers that farmers already visit. We have not counted the holdings in this belt yet.', { x: 3.0, y: 3.75, w: 6.2, h: 1.05, fontSize: 14, color: PAPER })
  source(s, 'Source: FAO, Bangladesh Agricultural Census 2019, main results.')
  s.addNotes('0:35\u20131:05. "Bangladesh has 16.9 million farm holdings, and 92 percent are under about one hectare. Fourteen million grow Aman rice. We start where smoke meets rice: plots near kilns and factories in Savar, Gazipur and Narayanganj. We have not counted those holdings yet, so we will not give you a made-up market size."')

  s = slide('Light', 'One scan answers three questions')
  s.addImage({ path: SHOTS + 'verdict-card.jpg', x: 0.6, y: 1.35, w: 5.0, h: 5.0 * ratio(SHOTS + 'verdict-card.jpg'), altText: 'Live scan result: chemical injury most likely, do not spray fungicide or pesticide, evidence for each cause' })
  const qx = 5.95, qw = 9.4 - qx
  const qa = [['Why is the leaf damaged?', 'Disease, smoke or chemical, or heavy metal, with every reason shown', CHEM], ['Should I spray?', 'No, when pollution evidence is strong. Plus the safe hours in the next 48', ACCENT], ['How sure is it?', '"Not sure" when evidence conflicts, and a referral to an agriculture officer', METAL]]
  qa.forEach(([q, a, c], i) => {
    const y = 1.3 + i * 1.0
    s.addShape(pres.ShapeType.ellipse, { x: qx, y: y + 0.06, w: 0.22, h: 0.22, fill: { color: c }, line: { color: c, width: 0 } })
    text(s, q, { x: qx + 0.35, y, w: qw - 0.35, h: 0.35, fontSize: 16, bold: true, color: DARK })
    text(s, a, { x: qx + 0.35, y: y + 0.36, w: qw - 0.35, h: 0.62, fontSize: 13 })
  })
  box(s, 0.6, 4.35, 8.8, 0.65, SOFT)
  text(s, 'Photo apps such as Plantix and Krishoker Janala already name diseases. In our search we found none that checks wind exposure from pollution sources.', { x: 0.8, y: 4.43, w: 8.4, h: 0.5, fontSize: 13, valign: 'middle' })
  source(s, 'Live scan on the Narayanganj demo plot, 20 Dec 2026, from the running app.')
  s.addNotes('1:05\u20131:40. "AgroSentinel answers three questions from one scan. Why is the leaf damaged: disease, smoke or chemical, or heavy metal, with every reason shown. Should I spray: when the pollution evidence is strong, it says no. And how sure is it: when the evidence conflicts, it says not sure and sends the farmer to an officer. Photo apps like Plantix already name diseases; in our search we found none that checks wind exposure from pollution sources."\n\nSay "we have not found one", never "nobody does this".')

  s = slide('Light', 'Beyond a wrapper: the AI is a witness, not the judge')
  const inputs = [['Leaf photo', 'Gemini reports what it sees, as checked JSON'], ['7 days of real wind', 'A published plume model (Pasquill\u2013Gifford)'], ['Kilns and factories', 'Mapped sites from OpenStreetMap'], ['Water, lab, survey', 'Canal, lab tests, the farmer\u2019s weekly answers']]
  inputs.forEach(([h, t], i) => {
    const y = 1.3 + i * 0.85
    box(s, 0.6, y, 2.75, 0.72, i === 0 ? 'FBE9DA' : SOFT)
    text(s, h, { x: 0.75, y: y + 0.06, w: 2.5, h: 0.3, fontSize: 14, bold: true, color: DARK })
    text(s, t, { x: 0.75, y: y + 0.36, w: 2.5, h: 0.32, fontSize: 11, color: INK })
    arrow(s, 3.4, y + 0.36, 0.45, (2.95 - (y + 0.36)) * 0.6, MUTED)
  })
  box(s, 3.9, 1.95, 2.45, 2.0, DARK)
  text(s, 'Our rules engine', { x: 4.05, y: 2.08, w: 2.2, h: 0.35, fontSize: 16, bold: true, color: GOLD })
  text(s, 'Scores each cause, applies safety overrides, says "not sure" when evidence conflicts. TypeScript, 217 automated tests.', { x: 4.05, y: 2.48, w: 2.2, h: 1.4, fontSize: 12, color: PAPER })
  const outs = [['Verdict and every reason', CHEM], ['Spray blocked, safe hours', ACCENT], ['Second opinion by odds (shown, never changes the verdict)', METAL]]
  outs.forEach(([t, c], i) => {
    const y = 1.55 + i * 0.95
    arrow(s, 6.4, 2.95, 0.4, (y + 0.36 - 2.95) * 0.8, MUTED)
    box(s, 6.85, y, 2.55, 0.72, PAPER, LINE)
    s.addShape(pres.ShapeType.ellipse, { x: 6.98, y: y + 0.26, w: 0.2, h: 0.2, fill: { color: c }, line: { color: c, width: 0 } })
    text(s, t, { x: 7.28, y: y + 0.06, w: 2.05, h: 0.6, fontSize: 12, bold: i < 2, color: INK, valign: 'middle' })
  })
  box(s, 0.6, 4.75, 8.8, 0.38, 'FBE9DA')
  text(s, 'Officers label scans blind. Their labels measure the app and never feed back in as evidence.', { x: 0.8, y: 4.78, w: 8.4, h: 0.32, fontSize: 13, bold: true, color: DARK, valign: 'middle' })
  s.addNotes('1:40\u20132:10. "This is not a prompt wrapper. Gemini only reports what it sees in the photo. Our own code adds seven days of real wind run through a published plume model, kilns and factories mapped in OpenStreetMap, water tests and the farmer\'s survey. A rules engine with 217 automated tests makes the decision and can block the spray. Officers label scans blind, and those labels measure us; they never feed back as evidence."\n\nIf asked: the assistant also only reads the plot through our tools, and code checks its answers. We trained our own classifier too, measured it, and left it out. Also worth saying: every scan scores all three causes, so a heavy-metal status is reported even when metal is not the primary one \u2014 nothing is only computed when convenient. And anyone, including a judge, can try the same blind labelling move an officer makes, on /demo, before seeing the app\'s answer.')

  s = slide('Light', 'Take the evidence away and the answers get worse')
  const order = ['photo', 'photo_weather', 'photo_plume', 'full_minus_metal', 'full_minus_plume', 'full']
  text(s, `Right answers out of ${ABL.caseCount} scenarios`, { x: 0.6, y: 1.3, w: 5.6, h: 0.35, fontSize: 14, bold: true })
  const barMax = 2.9
  order.forEach((id, i) => {
    const y = 1.8 + i * 0.5, row = v(id), isFull = id === 'full'
    text(s, row.label, { x: 0.6, y, w: 2.45, h: 0.4, fontSize: 12, bold: isFull, align: 'right', valign: 'middle' })
    s.addShape(pres.ShapeType.rect, { x: 3.2, y: y + 0.06, w: barMax, h: 0.28, fill: { color: SOFT }, line: { color: SOFT, width: 0 } })
    s.addShape(pres.ShapeType.rect, { x: 3.2, y: y + 0.06, w: Math.max(0.02, (barMax * row.correct) / ABL.caseCount), h: 0.28, fill: { color: isFull ? ACCENT : DARK }, line: { color: isFull ? ACCENT : DARK, width: 0 } })
    text(s, String(row.correct), { x: 3.25 + barMax, y, w: 0.4, h: 0.4, fontSize: 12, bold: true, valign: 'middle' })
  })
  text(s, [
    { text: `Photo alone: ${photo.correct} of ${ABL.caseCount}`, options: { bold: true, breakLine: true } },
    { text: `All the evidence: ${full.correct} of ${ABL.caseCount}, ${notSure} answered "not sure", and ${full.falseDisease} smoke or metal cases called disease.`, options: { breakLine: true } },
    { text: ' ', options: { breakLine: true, fontSize: 8 } },
    { text: `Synthetic: ${ABL.caseCount} scenarios we wrote, with the true cause chosen by us. They show what each kind of evidence changes, not field accuracy.`, options: { italic: true, color: MUTED } },
  ], { x: 6.55, y: 1.4, w: 2.85, h: 3.5, fontSize: 14 })
  source(s, `Source: npm run ablation, data/ablation.json (code version ${ABL.commit}). Ranges and macro-F1 on the app\u2019s accuracy page.`)
  s.addNotes(`2:10\u20132:40. "Does the extra evidence matter? We took it away. On ${ABL.caseCount} scenarios we wrote ourselves, synthetic and not field accuracy, the photo alone got ${photo.correct} right. With wind, sources, water and survey: ${full.correct}, and not one smoke or metal case was called disease. Most of the rest it answered not sure, which is what we want when evidence is missing."\n\nSay the word synthetic before anyone asks.`)

  s = slide('Light', 'Farmers use it free. Organisations pay for evidence')
  const buyers = [
    ['Input dealers', 'Area dashboard: what is damaging crops nearby this week', 'Monthly subscription', 'Stock the right products; keep farmers\u2019 trust'],
    ['NGOs, DAE, DoE', 'District view from shared, anonymised scans; where pollution is suspected', 'Annual licence', 'Target extension work and inspections'],
    ['Insurers, exporters', 'Per-plot risk feed with an example trigger; soil-metal screening flags', 'Per report or per API call', 'Price risk; screen sourcing areas'],
  ]
  buyers.forEach(([who, gets, pays, why], i) => {
    const x = 0.6 + i * 3.0
    box(s, x, 1.35, 2.8, 2.85, i === 1 ? DARK : SOFT)
    const on = i === 1
    text(s, who, { x: x + 0.2, y: 1.5, w: 2.4, h: 0.4, fontSize: 18, bold: true, color: on ? GOLD : DARK })
    text(s, gets, { x: x + 0.2, y: 1.95, w: 2.4, h: 0.95, fontSize: 13, color: on ? PAPER : INK })
    text(s, pays, { x: x + 0.2, y: 2.95, w: 2.4, h: 0.35, fontSize: 14, bold: true, color: ACCENT })
    text(s, why, { x: x + 0.2, y: 3.35, w: 2.4, h: 0.75, fontSize: 12, italic: true, color: on ? ONDARK : MUTED })
  })
  text(s, [
    { text: 'Built: ', options: { bold: true } }, { text: 'the partner feed with keys, a log of every pull and no names or places; the dealer dashboard; the insurer example.', options: { breakLine: true } },
    { text: 'Not yet: ', options: { bold: true } }, { text: 'prices. We set them after talking to buyers.' },
  ], { x: 0.6, y: 4.38, w: 8.8, h: 0.7, fontSize: 14 })
  s.addNotes('2:40\u20133:20. "Farmers use it free; that is how we get scans. The organisations that need what those scans reveal pay. Input dealers get an area dashboard of what is damaging crops nearby, as a monthly subscription. NGOs, DAE and the Department of Environment get district views from shared, anonymised scans, under licence. Insurers and exporters pay per report for per-plot risk and screening flags. The partner feed is already built, with keys, logging and no names. Prices we set only after talking to buyers."\n\nHard question: why would a dealer pay to hear "do not spray"? A real tension: the offer is trust and knowing what the area needs, and we have to test it. NGO, government and insurer buyers do not have this conflict.')

  s = slide('Light', 'Cheap to run: about a tenth of a US cent per scan')
  stat(s, 0.6, 1.35, 2.9, 2.0, `$${costUsd.toFixed(4)}`, `AI cost of one scan, measured on ${COST.calls.length} real calls (about BDT ${(costUsd * BDT_PER_USD).toFixed(2)})`)
  stat(s, 0.6, 3.5, 2.9, 1.45, `${costSec.toFixed(1)} s`, `average photo-model answer (${secRange[0]}\u2013${secRange[1]} s)`)
  text(s, 'Photo-model cost per month', { x: 3.8, y: 1.35, w: 2.7, h: 0.35, fontSize: 14, bold: true })
  ;[10_000, 100_000, 1_000_000].forEach((n, i) => {
    const y = 1.8 + i * 0.72
    box(s, 3.8, y, 2.7, 0.6, i === 2 ? DARK : SOFT)
    text(s, `${n.toLocaleString('en-US')} scans`, { x: 3.95, y, w: 1.5, h: 0.6, fontSize: 14, color: i === 2 ? PAPER : INK, valign: 'middle' })
    text(s, money(n * costUsd), { x: 5.3, y, w: 1.05, h: 0.6, fontSize: 18, bold: true, color: i === 2 ? GOLD : ACCENT, align: 'right', valign: 'middle' })
  })
  text(s, 'The measured cost times the number of scans. Hosting, SMS and support are extra and not measured, so we claim no margin.', { x: 3.8, y: 3.98, w: 2.7, h: 1.0, fontSize: 11, italic: true, color: MUTED })
  text(s, 'Why it scales', { x: 6.85, y: 1.35, w: 2.55, h: 0.35, fontSize: 14, bold: true })
  text(s, [
    { text: 'Weather (Open-Meteo) covers the whole country', options: { bullet: true, breakLine: true } },
    { text: 'Kiln and factory sites come from OpenStreetMap; a new area is a new map box in our import script', options: { bullet: true, breakLine: true } },
    { text: 'Photos are shrunk on the phone; scans queue when offline', options: { bullet: true, breakLine: true } },
    { text: 'Partners pull a feed or connect their AI tools (MCP)', options: { bullet: true } },
  ], { x: 6.85, y: 1.8, w: 2.55, h: 3.2, fontSize: 12, paraSpaceAfter: 6 })
  source(s, `Source: npm run cost, data/cost.json: ${COST.model}, ${COST.ranAt.slice(0, 10)}, token counts at Google list price; USD 1 = BDT ${BDT_PER_USD}.`)
  s.addNotes(`3:20\u20133:50. "It is cheap to run. We measured the AI cost on real calls: about a tenth of a US cent per scan, ${Math.round(costUsd * BDT_PER_USD * 100)} paisa. A million scans a month is about ${money(1_000_000 * costUsd)} of model cost. Hosting and support come on top, and we have not measured them, so we claim no margin. Weather and map data cover the whole country, and a new area is a new map box in our import script."`)

  s = slide('Tint', 'Go to market through people farmers already trust')
  const phases = [
    ['Pilot', 'First 3 months', 'One union in the industrial belt, with the Upazila agriculture office. Free for farmers. Officers label scans blind, so field accuracy gets measured.'],
    ['Dealers', 'Months 3\u20136', 'Area dashboard for input dealers in the pilot area. Test what they will pay, and whether "do not spray" advice keeps their customers.'],
    ['Organisations', 'Months 6\u201312', 'District feeds for NGOs, DAE and the Department of Environment. Insurer and exporter pilots on the per-plot feed.'],
  ]
  s.addShape(pres.ShapeType.line, { x: 0.85, y: 1.72, w: 8.3, h: 0, line: { color: DARK, width: 2 } })
  phases.forEach(([h, when, t], i) => {
    const x = 0.6 + i * 3.0
    dot(s, x, 1.47, 0.5, String(i + 1), i === 0 ? ACCENT : DARK)
    text(s, h, { x: x + 0.65, y: 1.42, w: 2.2, h: 0.35, fontSize: 18, bold: true, color: DARK })
    text(s, when, { x: x + 0.65, y: 1.77, w: 2.2, h: 0.3, fontSize: 12, color: MUTED })
    box(s, x, 2.3, 2.8, 2.15, PAPER, LINE)
    text(s, t, { x: x + 0.18, y: 2.43, w: 2.45, h: 1.95, fontSize: 14 })
  })
  text(s, 'A plan, not yet started. Timings are our estimates.', { x: 0.6, y: 4.6, w: 8.8, h: 0.35, fontSize: 13, italic: true, color: MUTED })
  s.addNotes('3:50\u20134:20. "We go to market through people farmers already trust. First, a pilot in one union with the Upazila agriculture office: free for farmers, and officers label scans blind, so we finally measure field accuracy. Then dealers in that area, where we test what they will pay. Then district feeds for NGOs and government, and insurer pilots."')

  s = slide('Light', 'Impact we can count')
  const sdgs = [
    ['2.4', 'Sustainable farming', 'Scans where spraying was advised against: sprays that did not have to happen', BIO],
    ['3.9', 'Less harm from chemicals and pollution', 'Fewer unneeded pesticide sprays; smoke exposure made visible to the farmer', CHEM],
    ['12.4', 'Chemicals management', 'Complaint letters and verifiable evidence reports for the Department of Environment', METAL],
  ]
  sdgs.forEach(([n, h, t, c], i) => {
    const x = 0.6 + i * 3.0
    box(s, x, 1.35, 2.8, 3.0, SOFT)
    text(s, `SDG ${n}`, { x: x + 0.2, y: 1.5, w: 2.4, h: 0.65, fontSize: 32, bold: true, color: c })
    text(s, h, { x: x + 0.2, y: 2.2, w: 2.4, h: 0.6, fontSize: 16, bold: true, color: DARK })
    text(s, t, { x: x + 0.2, y: 2.85, w: 2.4, h: 1.4, fontSize: 14 })
  })
  text(s, 'Counted in the app today, per district and without names. The partner feed reports them.', { x: 0.6, y: 4.55, w: 8.8, h: 0.4, fontSize: 14, italic: true, color: MUTED })
  s.addNotes('4:20\u20134:40. "Every scan where we advise against spraying is a spray that did not have to happen: that is SDG 2.4 and 3.9. Every complaint letter and verifiable report is evidence for chemicals management, SDG 12.4. The app counts all three per district, without names."')

  s = slide('Dark', 'What is proven, and what is not yet')
  text(s, 'Measured', { x: 0.6, y: 1.3, w: 4.2, h: 0.4, fontSize: 18, bold: true, color: GOLD })
  text(s, [
    { text: 'Naming the disease from a photo: Gemini 6 of 70 field photos, our own model 27 of 84. So the app names no disease.', options: { bullet: true, breakLine: true } },
    { text: `AI cost about $${costUsd.toFixed(4)} per scan; ${costSec.toFixed(1)} s average answer`, options: { bullet: true, breakLine: true } },
    { text: '217 automated tests and 24 browser flows pass', options: { bullet: true } },
  ], { x: 0.6, y: 1.8, w: 4.2, h: 3.1, fontSize: 14, color: PAPER, paraSpaceAfter: 8 })
  text(s, 'Not yet', { x: 5.2, y: 1.3, w: 4.2, h: 0.4, fontSize: 18, bold: true, color: GOLD })
  text(s, [
    { text: 'Smoke and metal accuracy in the field: officers\u2019 blind labels will measure it', options: { bullet: true, breakLine: true } },
    { text: 'Prices that buyers accept', options: { bullet: true, breakLine: true } },
    { text: 'A surveyed list of which sites are running and what they emit', options: { bullet: true } },
  ], { x: 5.2, y: 1.8, w: 4.2, h: 3.1, fontSize: 14, color: PAPER, paraSpaceAfter: 8 })
  source(s, 'Data: Dhan-Shomadhan (CC BY 4.0), UCI Rice Leaf Diseases (CC BY 4.0); results in data/ and on the app\u2019s accuracy page. The photo sets differ, so do not compare the two scores.', true)
  s.addNotes('4:40\u20134:55. "We tell you what is proven. Naming diseases from a photo is not reliable yet, 6 of 70 for Gemini, so the app names none. Smoke and metal accuracy in the field is not measured yet; the officer labels will measure it."\n\nIf the team has done farmer or dealer interviews, add one line here quoting only what was said.')

  s = slide('Cover')
  text(s, 'Before you spray, know why the leaf is damaged', { x: 0.6, y: 0.9, w: 6.0, h: 1.4, fontSize: 34, bold: true, color: PAPER })
  text(s, 'What we are looking for', { x: 0.6, y: 2.55, w: 6.0, h: 0.4, fontSize: 18, bold: true, color: GOLD })
  text(s, [
    { text: 'One union to pilot with, and an agriculture officer to label scans blind', options: { bullet: true, breakLine: true } },
    { text: 'Introductions to input dealers, NGOs and insurers', options: { bullet: true } },
  ], { x: 0.6, y: 3.0, w: 6.0, h: 1.0, fontSize: 16, color: ONDARK, paraSpaceAfter: 6 })
  text(s, 'Decision support, not a laboratory test.  \u00b7  Team Green Hydra  \u00b7  Aethermind 2026', { x: 0.6, y: 4.85, w: 6.2, h: 0.3, fontSize: 12, color: 'AFC2B6' })
  box(s, 7.05, 1.0, 2.35, 2.35, PAPER, PAPER, 0.08)
  s.addImage({ data: qr, x: 7.2, y: 1.15, w: 2.05, h: 2.05, altText: 'QR code linking to the project repository' })
  text(s, 'Code, data and every number in this deck', { x: 6.9, y: 3.5, w: 2.65, h: 0.55, fontSize: 12, color: ONDARK, align: 'center' })
  text(s, REPO_URL.replace('https://', ''), { x: 6.75, y: 4.05, w: 2.95, h: 0.3, fontSize: 10, color: GOLD, align: 'center' })
  s.addNotes('4:55\u20135:00. "Before you spray, know why the leaf is damaged. We are looking for one union to pilot with, and introductions to dealers, NGOs and insurers. Thank you." Then stop and wait for questions. Answers to the likely questions are in docs/PITCH_SCRIPT.md.')

  // ───────── Appendix ─────────
  section = 'Appendix'; pres.addSection({ title: section })
  s = slide('Cover')
  text(s, 'Appendix', { x: 0.6, y: 1.8, w: 8.8, h: 0.8, fontSize: 40, bold: true, color: PAPER })
  text(s, 'Screens from the running app, as a backup for the live demo, and detail for questions.', { x: 0.6, y: 2.7, w: 8.0, h: 0.8, fontSize: 18, color: ONDARK })
  s.addNotes('Only for questions or if the live demo fails.')

  s = slide('Light', 'What the farmer and the dealer see')
  text(s, 'Farmer: result of a scan', { x: 0.6, y: 1.3, w: 4.3, h: 0.35, fontSize: 14, bold: true, color: DARK })
  s.addImage({ path: SHOTS + 'verdict-card.jpg', x: 0.6, y: 1.7, w: 4.3, h: 4.3 * ratio(SHOTS + 'verdict-card.jpg'), altText: 'Scan result: chemical injury most likely, with a do-not-spray warning' })
  text(s, 'Dealer: area dashboard', { x: 5.1, y: 1.3, w: 4.3, h: 0.35, fontSize: 14, bold: true, color: DARK })
  s.addImage({ path: SHOTS + 'dealer-desktop.jpg', x: 5.1, y: 1.7, w: 4.3, h: 4.3 * ratio(SHOTS + 'dealer-desktop.jpg'), altText: 'Area dashboard with shared scans on a map and totals' })
  source(s, 'Screens from the running app. The dashboard uses labelled synthetic data.')
  s.addNotes('If the live demo fails, use this slide. Say that the dealer data is synthetic.')

  s = slide('Light', 'A second check, and data buyers can use')
  s.addImage({ path: SHOTS + 'second-opinion-card.jpg', x: 1.9, y: 1.2, w: 6.2, h: 6.2 * ratio(SHOTS + 'second-opinion-card.jpg'), altText: 'Second opinion panel: smoke or chemical most likely, with the clues that drove it and how to check' })
  const cardsW = 1.85 / ratio(SHOTS + 'partner-data-cards.jpg')
  s.addImage({ path: SHOTS + 'partner-data-cards.jpg', x: (10 - cardsW) / 2, y: 3.05, w: cardsW, h: 1.85, altText: 'What government, insurer, exporter and NGO buyers each receive from the partner feed' })
  source(s, 'Screens from the running app. The odds in the second opinion are set by hand and not yet validated.')
  s.addNotes('Feeds carry no names, photos or locations; plots appear as codes; every pull is logged. If asked whether anyone buys this yet: no, we have not spoken to buyers.')

  s = slide('Light', 'In Bangla, and ready to take to an office')
  const bw = shot(s, 'bangla-result-phone.jpg', 0.6, 1.15, 3.8, 'Phone screen in Bangla: chemical or smoke damage, do not spray')
  const lw = shot(s, 'complaint-letter.jpg', 0.85 + bw, 1.15, 3.8, 'Bangla complaint letter to the Department of Environment filled from a scan')
  const tx = 1.15 + bw + lw
  text(s, [
    { text: 'One tap switches the farmer\u2019s screens to Bangla, including the reasons', options: { bullet: true, breakLine: true } },
    { text: 'A pollution result becomes a one-page letter to the Department of Environment', options: { bullet: true, breakLine: true } },
    { text: 'Fixed wording from the scan record. It says this is not a lab result and accuses no one', options: { bullet: true } },
  ], { x: tx, y: 1.35, w: 9.4 - tx, h: 3.5, fontSize: 15, paraSpaceAfter: 10 })
  source(s, 'Screens from the running app. The Bangla wording has not yet been reviewed by a second reader.')
  s.addNotes('Nothing is sent from the app: the farmer reads, signs and submits it. The sites named were upwind, which does not prove they caused the damage.')

  s = slide('Light', 'Beyond one photo: the plot and its neighbourhood')
  const w1 = shot(s, 'wind-map-phone.jpg', 0.6, 1.15, 3.75, 'Map around a plot with this hour\u2019s wind cones from mapped sites')
  const w2 = shot(s, 'risk-indicator.jpg', 0.8 + w1, 1.15, 3.75, 'Risk indicator out of 100 with each factor and what could not be checked')
  const nx = 1.1 + w1 + w2
  text(s, [
    { text: 'Draw the plot on a map; see where this hour\u2019s wind carries smoke', options: { bullet: true, breakLine: true } },
    { text: 'A risk indicator that shows its parts, and what it could not check', options: { bullet: true, breakLine: true } },
    { text: 'Opt-in spray and dirty-water warnings to neighbours, without names', options: { bullet: true, breakLine: true } },
    { text: 'Field reports with readings, shown only after a supervisor approves', options: { bullet: true } },
  ], { x: nx, y: 1.3, w: 9.4 - nx, h: 3.6, fontSize: 14, paraSpaceAfter: 9 })
  source(s, 'Screens from the running app. Indicator weights are hand-set; alerts and field reports have only been tried with test accounts.')
  s.addNotes('The indicator is not a measurement or a chance of loss. Its map shows direction for one hour; the smoke score uses the 7-day plume model.')

  s = slide('Light', 'Detail: what one scan costs, and who checks it')
  stat(s, 0.6, 1.4, 2.8, 2.2, `$${costUsd.toFixed(4)}`, `per scan: ${Math.round(costIn).toLocaleString('en-US')} tokens in, ${Math.round(costOut)} out, on average`)
  stat(s, 3.6, 1.4, 2.8, 2.2, `${costSec.toFixed(1)} s`, `average answer, ${secRange[0]} to ${secRange[1]} s, retries included. After 50 s the scan answers "not sure"`)
  text(s, [
    { text: 'Officers and field workers label shared scans before seeing the app\u2019s answer', options: { bullet: true, breakLine: true } },
    { text: 'Only an officer\u2019s label counts as a confirmation', options: { bullet: true, breakLine: true } },
    { text: 'The accuracy page shows agreement with a 95% range', options: { bullet: true } },
  ], { x: 6.7, y: 1.4, w: 2.7, h: 2.6, fontSize: 13, paraSpaceAfter: 6 })
  text(s, `Measured on ${COST.calls.length} real calls to ${COST.model} on ${COST.ranAt.slice(0, 10)} with public field photos, from the token counts the API returns, at Google list price. Photo analysis only: not hosting, SMS or field checks.`, { x: 0.6, y: 3.9, w: 8.8, h: 0.9, fontSize: 14 })
  source(s, 'Source: npm run cost, data/cost.json (shown on the accuracy page); price list at ai.google.dev/gemini-api/docs/pricing')
  s.addNotes('A scan waits for the model: say so if the live scan takes 10 to 20 seconds. A photo scanned before is not sent again; the result page then says the analysis was reused.')

  s = slide('Light', 'Anyone can try the blind move an officer makes')
  const pw = shot(s, 'scan-examples-practice.jpg', 0.6, 1.3, 3.85, 'A sample result on the scan page: the chemical-burn case, with a heavy-metal status line and the practice reveal \u2014 \u201cThe app had said smoke or chemical signs\u2026 you disagree\u2026\u201d')
  const px = 0.9 + pw, pw2 = 9.4 - px
  text(s, [
    { text: '/scan\u2019s three sample results, and /demo, both let anyone pick a finding first and reveal the app\u2019s answer after \u2014 the same blind move an officer makes on /officer', options: { bullet: true, breakLine: true } },
    { text: 'Practice only: run entirely on the page, nothing is sent to the server, never counted on /evaluate', options: { bullet: true, breakLine: true } },
    { text: '/demo needs no login or plot, so officer and field accounts (who have none of their own) can reach it directly', options: { bullet: true, breakLine: true } },
    { text: 'Every result, practice or live, also carries the heavy-metal status line shown here \u2014 scored on every scan, not only when metal is the primary cause', options: { bullet: true } },
  ], { x: px, y: 1.3, w: pw2, h: 3.7, fontSize: 14, paraSpaceAfter: 9 })
  source(s, 'Screen from the running app, 21 Dec 2026.')
  s.addNotes('Good to show if a judge asks to try the app themselves, or asks how officer labelling actually works: hand them a phone on /demo and let them pick a finding before you reveal the app\u2019s answer.')

  await pres.writeFile({ fileName: OUT })
  // Write the palette into the theme, so PowerPoint's and Keynote's colour pickers offer the deck's colours.
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT))
  const themePath = Object.keys(zip.files).find((f) => /^ppt\/theme\/theme\d+\.xml$/.test(f))
  const xml = await zip.file(themePath).async('string')
  const slot = (k) => `<a:${k}><a:srgbClr val="${THEME.colors[k]}"/></a:${k}>`
  const scheme = `<a:clrScheme name="${THEME.name}">${Object.keys(THEME.colors).map(slot).join('')}</a:clrScheme>`
  zip.file(themePath, xml.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, scheme))
  // Copy into a fresh archive without folder entries: some cloud services refuse decks that have them.
  const clean = new JSZip()
  for (const [name, entry] of Object.entries(zip.files)) if (!entry.dir) clean.file(name, await entry.async('uint8array'), { createFolders: false })
  fs.writeFileSync(OUT, await clean.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }))
  console.log('wrote', path.relative(ROOT, OUT))
}

build().catch((e) => { console.error(e); process.exit(1) })
