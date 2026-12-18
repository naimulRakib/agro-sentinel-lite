/**
 * Builds docs/AgroSentinel-pitch.pptx. Numbers on the evidence and cost slides are read from
 * data/ablation.json and data/cost.json; screenshots from docs/screenshots.
 *
 *   npm install --no-save pptxgenjs && node docs/deck/build.js
 *
 * pptxgenjs is not a project dependency. Charts are drawn with shapes because Keynote shows
 * imported native charts as blank.
 */
const pptxgen = require('pptxgenjs')
const pres = new pptxgen()
pres.layout = 'LAYOUT_16x9' // 10 x 5.625 in
pres.title = 'AgroSentinel pitch'
pres.author = 'Team Green Hydra'

const DARK = '1D3B29', PAPER = 'FFFFFF', INK = '1F2A24', MUTED = '5B6B62', SOFT = 'EEF3EF', ACCENT = 'D9731A'
const F = 'Calibri'
const notes = (s, t) => s.addNotes(t)

function title(s, text, dark = false) {
  s.addText(text, { x: 0.6, y: 0.4, w: 8.8, h: 0.9, fontFace: F, fontSize: 28, bold: true, color: dark ? PAPER : DARK, valign: 'top', margin: 0, isTextBox: true })
}
function source(s, text, dark = false) {
  s.addText(text, { x: 0.6, y: 5.05, w: 8.8, h: 0.35, fontFace: F, fontSize: 10, color: dark ? 'C9D6CD' : MUTED, margin: 0, valign: 'top', isTextBox: true })
}
function stat(s, x, y, w, big, label, dark = false, h = 2.1) {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.12, fill: { color: dark ? '2B5039' : SOFT }, line: { color: dark ? '2B5039' : SOFT, width: 0 } })
  s.addText(big, { x: x + 0.2, y: y + 0.2, w: w - 0.4, h: 0.85, fontFace: F, fontSize: 40, bold: true, color: ACCENT, margin: 0, valign: 'middle', isTextBox: true })
  s.addText(label, { x: x + 0.2, y: y + 1.05, w: w - 0.4, h: h - 1.2, fontFace: F, fontSize: 14, color: dark ? PAPER : INK, margin: 0, valign: 'top', isTextBox: true })
}

const ROOT = require('path').resolve(__dirname, '../..') + '/'
const SHOTS = ROOT + 'docs/screenshots/'
// Numbers on the slides come from the generated result files, never typed in.
const ABL = require(ROOT + 'data/ablation.json')
const COST = require(ROOT + 'data/cost.json')
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
const costIn = avg(COST.calls.map((c) => c.tokensIn)), costOut = avg(COST.calls.map((c) => c.tokensOut))
const costUsd = (costIn * 0.3 + costOut * 2.5) / 1e6 // Gemini Flash-Lite list price, as in lib/engine/cost.ts
const costSec = avg(COST.calls.map((c) => c.ms)) / 1000
const secRange = [Math.min(...COST.calls.map((c) => c.ms)), Math.max(...COST.calls.map((c) => c.ms))].map((ms) => Math.round(ms / 1000))
const v = (id) => ABL.variants.find((x) => x.id === id)
const dims = (f) => { const b = require('fs').readFileSync(SHOTS + f); for (let i = 2; i < b.length;) { const m = b[i + 1], len = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) return b.readUInt16BE(i + 5) / b.readUInt16BE(i + 7); i += 2 + len } } // height / width

// 1 Title
let s = pres.addSlide(); s.background = { color: DARK }
s.addText('AgroSentinel', { x: 0.7, y: 1.3, w: 8.6, h: 1.0, fontFace: F, fontSize: 54, bold: true, color: PAPER, margin: 0, isTextBox: true })
s.addText('Is it disease, smoke, or metal?', { x: 0.7, y: 2.3, w: 8.6, h: 0.7, fontFace: F, fontSize: 28, color: 'F2C48D', margin: 0, isTextBox: true })
s.addText('A tool that helps rice farmers tell crop disease from smoke or water damage, and tells them when spraying will not help.', { x: 0.7, y: 3.3, w: 7.6, h: 0.9, fontFace: F, fontSize: 16, color: 'DCE6DF', margin: 0, valign: 'top', isTextBox: true })
s.addText('Team Green Hydra  ·  Aethermind 2026  ·  Research prototype', { x: 0.7, y: 4.8, w: 8.6, h: 0.4, fontFace: F, fontSize: 12, color: 'AFC2B6', margin: 0, isTextBox: true })
notes(s, 'Open with the one-sentence problem. Say this is a research prototype, not a government service.')

// 2 Problem
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'Pollution damage looks like disease')
s.addText([
  { text: 'A farmer who reads smoke or water damage as disease buys a spray that cannot help.', options: { bullet: true, breakLine: true } },
  { text: 'We have not measured how often this mistake happens, so we quote no percentage.', options: { bullet: true } },
], { x: 0.6, y: 1.5, w: 4.6, h: 2.6, fontFace: F, fontSize: 16, color: INK, paraSpaceAfter: 10, valign: 'top', margin: 0, isTextBox: true })
stat(s, 5.6, 1.5, 3.8, '9,187', 'brick kilns studied with satellite data, 2002 to 2024. Vegetation health declined near kilns, about 1% a year per marginal increase in kiln presence.', false, 2.8)
s.addText('This is vegetation health, not a measured rice yield loss.', { x: 5.6, y: 4.4, w: 3.8, h: 0.5, fontFace: F, fontSize: 12, italic: true, color: MUTED, margin: 0, valign: 'top', isTextBox: true })
source(s, 'Source: Mahzab, Bakhtiar, Mattsson, Anowar (2025), IFPRI discussion paper, abstract read.')
notes(s, 'Do not say the kiln study measured rice yield. It measured vegetation health from satellite data.')

// 3 Who
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'Who it is for: small rice farms')
stat(s, 0.6, 1.5, 2.8, '16.9M', 'agricultural holdings in Bangladesh')
stat(s, 3.6, 1.5, 2.8, '92%', 'are between 0.02 and 1.01 hectares (15.5 million holdings)')
stat(s, 6.6, 1.5, 2.8, '14.1M', 'holdings grow Aman rice; 13.5 million grow Boro')
s.addText('We start with rice farmers near industry in Savar, Gazipur and Narayanganj. We have not counted the holdings there yet.', { x: 0.6, y: 3.85, w: 8.8, h: 0.9, fontFace: F, fontSize: 16, color: INK, margin: 0, valign: 'top', isTextBox: true })
source(s, 'Source: FAO, Bangladesh Agricultural Census 2019, main results.')
notes(s, 'No local market size yet. Say so if asked.')

// 4 What exists
s = pres.addSlide(); s.background = { color: SOFT }
title(s, 'Others diagnose. We explain why')
s.addShape(pres.ShapeType.roundRect, { x: 0.6, y: 1.5, w: 4.2, h: 3.2, rectRadius: 0.12, fill: { color: PAPER }, line: { color: 'D5E0D8', width: 1 } })
s.addText('Already exists', { x: 0.85, y: 1.65, w: 3.7, h: 0.4, fontFace: F, fontSize: 20, bold: true, color: DARK, margin: 0, isTextBox: true })
s.addText('Photo diagnosis apps work in Bangladesh, including Plantix and Krishoker Janala. We say so before a judge does. In a short search we found none that checks wind exposure from pollution sources.', { x: 0.85, y: 2.15, w: 3.7, h: 2.4, fontFace: F, fontSize: 14, color: INK, margin: 0, valign: 'top', isTextBox: true })
s.addShape(pres.ShapeType.roundRect, { x: 5.2, y: 1.5, w: 4.2, h: 3.2, rectRadius: 0.12, fill: { color: DARK }, line: { color: DARK, width: 0 } })
s.addText('What we add', { x: 5.45, y: 1.65, w: 3.7, h: 0.4, fontFace: F, fontSize: 20, bold: true, color: PAPER, margin: 0, isTextBox: true })
s.addText([
  { text: 'Why the crop is damaged: disease, smoke or metal', options: { bullet: true, breakLine: true } },
  { text: 'When not to spray', options: { bullet: true, breakLine: true } },
  { text: '"Not sure" when evidence conflicts', options: { bullet: true, breakLine: true } },
  { text: 'A plan for each plot, with its sources', options: { bullet: true } },
], { x: 5.45, y: 2.15, w: 3.7, h: 2.4, fontFace: F, fontSize: 14, color: PAPER, paraSpaceAfter: 6, margin: 0, valign: 'top', isTextBox: true })
notes(s, 'Say "we have not found one", never "nobody does this".')

// 5 How it works
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'How it decides')
const steps = [['1', 'Leaf photo', 'The model reads what the leaf shows. It is one input, never the judge.'], ['2', 'Wind and water', 'A published smoke-plume model over 7 days of wind from mapped kilns and factories, plus water, lab and weekly survey answers.'], ['3', 'Verdict with reasons', 'Rules combine the evidence, show each reason, and block "spray" advice when pollution is likely. A second check by odds is shown beside it.']]
steps.forEach(([n, h, t], i) => {
  const x = 0.6 + i * 3.0
  s.addShape(pres.ShapeType.ellipse, { x, y: 1.6, w: 0.7, h: 0.7, fill: { color: ACCENT }, line: { color: ACCENT, width: 0 } })
  s.addText(n, { x, y: 1.6, w: 0.7, h: 0.7, fontFace: F, fontSize: 24, bold: true, color: PAPER, align: 'center', valign: 'middle', margin: 0, isTextBox: true })
  s.addText(h, { x, y: 2.5, w: 2.7, h: 0.45, fontFace: F, fontSize: 20, bold: true, color: DARK, margin: 0, isTextBox: true })
  s.addText(t, { x, y: 3.0, w: 2.7, h: 1.6, fontFace: F, fontSize: 14, color: INK, margin: 0, valign: 'top', isTextBox: true })
})
notes(s, 'Demo: kiln-burn case, then the "why" panel, then the wind map. The plume is a Gaussian model with air stability from sunshine, cloud and wind. It gives relative exposure, not a concentration. The second opinion uses odds we set by hand and never changes the verdict.')

// 6 The product (screenshots)
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'What the farmer and the dealer see')
s.addText('Farmer: result of a scan', { x: 0.6, y: 1.3, w: 4.3, h: 0.35, fontFace: F, fontSize: 14, bold: true, color: DARK, margin: 0, isTextBox: true })
s.addImage({ path: SHOTS + 'scan-result-desktop.jpg', x: 0.6, y: 1.7, w: 4.3, h: 2.6875, altText: 'Scan result: chemical injury most likely, with a do-not-spray warning' })
s.addText('Dealer: area dashboard', { x: 5.1, y: 1.3, w: 4.3, h: 0.35, fontFace: F, fontSize: 14, bold: true, color: DARK, margin: 0, isTextBox: true })
s.addImage({ path: SHOTS + 'dealer-desktop.jpg', x: 5.1, y: 1.7, w: 4.3, h: 2.6875, altText: 'Area dashboard with shared scans on a map and totals' })
source(s, 'Screens from the running app, 18 Dec 2026. The leaf picture is an AI-generated illustration; the dashboard uses labelled synthetic data.')
notes(s, 'If the live demo fails, use this slide. Say that the leaf picture is AI-generated and the dealer data is synthetic.')

// 6b Checks and buyers, on screen
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'A second check, and data buyers can use')
s.addImage({ path: SHOTS + 'second-opinion-card.jpg', x: 1.9, y: 1.2, w: 6.2, h: 1.646, altText: 'Second opinion panel: smoke or chemical 97 percent, with the clues that drove it and how to check' })
const cardsW = 1.85 / dims('partner-data-cards.jpg')
s.addImage({ path: SHOTS + 'partner-data-cards.jpg', x: (10 - cardsW) / 2, y: 3.05, w: cardsW, h: 1.85, altText: 'What government, insurer, exporter and NGO buyers each receive from the partner feed' })
source(s, 'Screens from the running app, 16 and 18 Dec 2026. The odds in the second opinion are set by hand and not yet validated.')
notes(s, 'Feeds carry no names, photos or locations; plots appear as codes; every pull is logged. If asked whether anyone buys this yet: no, we have not spoken to buyers.')

// 6c In the farmer's language
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'In Bangla, and ready to take to an office')
s.addImage({ path: SHOTS + 'bangla-result-phone.jpg', x: 0.6, y: 1.15, w: 1.95, h: 3.8, altText: 'Phone screen in Bangla: chemical or smoke damage, do not spray' })
s.addImage({ path: SHOTS + 'complaint-letter.jpg', x: 2.85, y: 1.15, w: 3.262, h: 3.8, altText: 'Bangla complaint letter to the Department of Environment filled from a scan' })
s.addText([
  { text: 'One tap switches the farmer\u2019s screens to Bangla, including why', options: { bullet: true, breakLine: true } },
  { text: 'A pollution result becomes a one-page letter to the Department of Environment', options: { bullet: true, breakLine: true } },
  { text: 'Fixed wording from the scan record. It says this is not a lab result and accuses no one', options: { bullet: true } },
], { x: 6.45, y: 1.35, w: 2.95, h: 3.4, fontFace: F, fontSize: 16, color: INK, paraSpaceAfter: 10, margin: 0, valign: 'top', isTextBox: true })
source(s, 'Screens from the running app, 16 Dec 2026. The Bangla wording has not yet been reviewed by a second reader.')
notes(s, 'Nothing is sent from the app: the farmer reads, signs and submits it. The sites named were upwind, which does not prove they caused the damage.')

// 6d The plot and its neighbourhood
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'Beyond one photo: the plot and its neighbourhood')
const H = 3.75
const w1 = H / dims('wind-map-phone.jpg'), w2 = H / dims('risk-indicator.jpg')
s.addImage({ path: SHOTS + 'wind-map-phone.jpg', x: 0.6, y: 1.15, w: w1, h: H, altText: 'Map around a plot with this hour\u2019s wind cones from mapped sites' })
s.addImage({ path: SHOTS + 'risk-indicator.jpg', x: 0.8 + w1, y: 1.15, w: w2, h: H, altText: 'Risk indicator out of 100 with each factor and what could not be checked' })
const tx = 1.1 + w1 + w2
s.addText([
  { text: 'Draw the plot on a map; see where this hour\u2019s wind carries smoke', options: { bullet: true, breakLine: true } },
  { text: 'A risk indicator that shows its parts, and what it could not check', options: { bullet: true, breakLine: true } },
  { text: 'Opt-in spray and dirty-water warnings to neighbours, without names', options: { bullet: true, breakLine: true } },
  { text: 'Field reports with readings (soil pH, water colour); a map to place them when GPS is rough; shown only after a supervisor approves', options: { bullet: true } },
], { x: tx, y: 1.3, w: 9.4 - tx, h: 3.6, fontFace: F, fontSize: 14, color: INK, paraSpaceAfter: 9, margin: 0, valign: 'top', isTextBox: true })
source(s, 'Screens from the running app, 16 Dec 2026. Indicator weights are hand-set; the alerts and field reports have only been tried with test accounts.')
notes(s, 'The indicator is not a measurement or a chance of loss. Its map shows direction for one hour; the smoke score uses the 7-day plume model.')

// 6 Honest results
s = pres.addSlide(); s.background = { color: DARK }
title(s, 'What we measured, honestly', true)
stat(s, 0.6, 1.5, 2.8, '6 / 70', 'field photos named correctly by Gemini (Bangladeshi rice photos)', true)
stat(s, 3.6, 1.5, 2.8, '27 / 84', 'field photos named correctly by our own trained model', true)
stat(s, 6.6, 1.5, 2.8, '0', 'diseases named by the app. Neither result is good enough.', true)
s.addText('Smoke and metal accuracy is not measured in the field yet. The photo sets differ, so do not compare the two scores.', { x: 0.6, y: 3.85, w: 8.8, h: 0.9, fontFace: F, fontSize: 16, color: 'DCE6DF', margin: 0, valign: 'top', isTextBox: true })
source(s, 'Data: Dhan-Shomadhan (CC BY 4.0), UCI Rice Leaf Diseases (CC BY 4.0). Results in the project repository.', true)
notes(s, 'This slide builds trust. Judges will ask about accuracy; answer with these numbers and say what is not measured.')

// 6e Evidence ablation (from data/ablation.json)
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'The photo alone is not enough')
const order = ['photo', 'photo_weather', 'photo_plume', 'full_minus_metal', 'full_minus_plume', 'full']
// Bars drawn as shapes: Keynote leaves imported native charts blank, and the team presents from a Mac.
s.addText(`Right answers out of ${ABL.caseCount} cases`, { x: 0.6, y: 1.3, w: 5.6, h: 0.35, fontFace: F, fontSize: 13, bold: true, color: INK, margin: 0, isTextBox: true })
const barMax = 2.9
order.forEach((id, i) => {
  const y = 1.8 + i * 0.52, row = v(id), full = id === 'full'
  s.addText(row.label, { x: 0.6, y, w: 2.45, h: 0.4, fontFace: F, fontSize: 12, bold: full, color: INK, align: 'right', valign: 'middle', margin: 0, isTextBox: true })
  s.addShape(pres.ShapeType.rect, { x: 3.2, y: y + 0.06, w: barMax, h: 0.28, fill: { color: 'EEF3EF' }, line: { color: 'EEF3EF', width: 0 } })
  s.addShape(pres.ShapeType.rect, { x: 3.2, y: y + 0.06, w: Math.max(0.02, (barMax * row.correct) / ABL.caseCount), h: 0.28, fill: { color: full ? ACCENT : DARK }, line: { color: full ? ACCENT : DARK, width: 0 } })
  s.addText(String(row.correct), { x: 3.25 + barMax, y, w: 0.4, h: 0.4, fontFace: F, fontSize: 12, bold: true, color: INK, valign: 'middle', margin: 0, isTextBox: true })
})
s.addText([
  { text: `Photo only: ${v('photo').correct} of ${ABL.caseCount} right.`, options: { bold: true, breakLine: true } },
  { text: `With wind, sources, water and survey: ${v('full').correct} of ${ABL.caseCount}, with ${v('full').total - v('full').answered} answered "not sure" and ${v('full').falseDisease} smoke or metal cases called disease.`, options: { breakLine: true } },
  { text: ' ', options: { breakLine: true, fontSize: 8 } },
  { text: `Synthetic: ${ABL.caseCount} scenarios we wrote before running, with the true cause chosen by us. This shows what each kind of evidence changes in the rules, not field accuracy.`, options: { italic: true, color: MUTED } },
], { x: 6.5, y: 1.4, w: 2.9, h: 3.4, fontFace: F, fontSize: 14, color: INK, margin: 0, valign: 'top', isTextBox: true })
source(s, `Source: npm run ablation, data/ablation.json (code version ${ABL.commit}). Ranges and macro-F1 on the accuracy page.`)
notes(s, 'This is the answer to "is it a wrapper": the model is one input; take the wind and water evidence away and most smoke and metal cases become "not sure" or wrong. Say the word synthetic before anyone asks. Real accuracy needs officer labels, which the app is collecting blind.')

// 7 Who pays
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'Farmers use it free. Others pay')
const rows = [
  [{ text: 'Buyer', options: { bold: true, color: PAPER, fill: { color: DARK } } }, { text: 'What they get', options: { bold: true, color: PAPER, fill: { color: DARK } } }, { text: 'How they pay', options: { bold: true, color: PAPER, fill: { color: DARK } } }],
  ['Agro-input dealers', 'Area dashboard: what is damaging crops nearby', 'Monthly subscription'],
  ['NGOs and DAE', 'District view from shared, anonymised scans', 'Licence'],
  ['Insurers, exporters', 'Per-plot risk with an example trigger (not a policy); screening flags', 'Per report'],
]
s.addTable(rows, { x: 0.6, y: 1.5, w: 8.8, colW: [2.4, 4.2, 2.2], fontFace: F, fontSize: 14, color: INK, border: { type: 'solid', color: 'D5E0D8', pt: 1 }, rowH: 0.55, valign: 'middle' })
s.addText('The data feed for these buyers is built. Prices are untested assumptions until we have spoken to them. What one scan costs us is measured (next slide).', { x: 0.6, y: 3.95, w: 8.8, h: 0.8, fontFace: F, fontSize: 16, color: INK, margin: 0, valign: 'top', isTextBox: true })
notes(s, 'A real tension: why would a dealer pay to tell farmers not to spray? NGO, DAE and insurer buyers do not have that conflict.')

// 7b Measured cost and the officer loop
s = pres.addSlide(); s.background = { color: PAPER }
title(s, 'What a scan costs, and who checks it')
stat(s, 0.6, 1.5, 2.8, `$${costUsd.toFixed(3)}`, `AI cost of one scan, measured on real calls (about BDT ${(costUsd * 120).toFixed(2)})`, false, 2.3)
stat(s, 3.6, 1.5, 2.8, `${costSec.toFixed(1)} s`, `Average photo-model answer, ${secRange[0]} to ${secRange[1]} s, retries included`, false, 2.3)
s.addText([
  { text: 'Officers and field workers label shared scans before seeing the app\'s answer', options: { bullet: true, breakLine: true } },
  { text: 'Only an officer\'s label counts as evidence; staff accounts are switched off after use', options: { bullet: true, breakLine: true } },
  { text: 'The accuracy page shows agreement with a 95% range', options: { bullet: true } },
], { x: 6.7, y: 1.5, w: 2.8, h: 2.3, fontFace: F, fontSize: 13, color: INK, paraSpaceAfter: 6, margin: 0, valign: 'top', isTextBox: true })
s.addText(`Measured on ${COST.calls.length} real calls to ${COST.model} on ${COST.ranAt.slice(0, 10)} (public field photos), from the token counts, at Google list price. Photo analysis only, not hosting or SMS.`, { x: 0.6, y: 4.0, w: 8.8, h: 0.8, fontFace: F, fontSize: 14, color: INK, margin: 0, valign: 'top', isTextBox: true })
source(s, 'Source: npm run cost, data/cost.json (shown on the accuracy page); price list at ai.google.dev/gemini-api/docs/pricing')
notes(s, 'Cost is measured from the token counts the API returns, saved by npm run cost and shown on the accuracy page. A scan waits for the model: say so if the live scan takes 10 to 20 seconds. It is only the photo model: hosting, SMS and field verification are extra, so do not call this a margin. The officer role is what turns scans into labelled data over time.')

// 8 Impact
s = pres.addSlide(); s.background = { color: SOFT }
title(s, 'Impact and what comes next')
s.addText('Goals it supports', { x: 0.6, y: 1.5, w: 4.2, h: 0.4, fontFace: F, fontSize: 20, bold: true, color: DARK, margin: 0, isTextBox: true })
s.addText([
  { text: 'SDG 2.4: sustainable agriculture', options: { bullet: true, breakLine: true } },
  { text: 'SDG 3.9: illness from hazardous chemicals and pollution', options: { bullet: true, breakLine: true } },
  { text: 'SDG 12.4: chemicals management', options: { bullet: true, breakLine: true } },
  { text: 'Counted in the app: scans where spraying was advised against, evidence reports, officer findings', options: { bullet: true } },
], { x: 0.6, y: 2.0, w: 4.2, h: 2.7, fontFace: F, fontSize: 14, color: INK, paraSpaceAfter: 6, margin: 0, valign: 'top', isTextBox: true })
s.addText('Next steps', { x: 5.2, y: 1.5, w: 4.2, h: 0.4, fontFace: F, fontSize: 20, bold: true, color: DARK, margin: 0, isTextBox: true })
s.addText([
  { text: 'Field test with one union', options: { bullet: true, breakLine: true } },
  { text: 'Blind comparison against an agriculture officer', options: { bullet: true, breakLine: true } },
  { text: 'Soil and water tests for the metal score', options: { bullet: true, breakLine: true } },
  { text: 'A surveyed list of real pollution sources', options: { bullet: true } },
], { x: 5.2, y: 2.0, w: 4.2, h: 2.7, fontFace: F, fontSize: 14, color: INK, paraSpaceAfter: 6, margin: 0, valign: 'top', isTextBox: true })

// 9 Close
s = pres.addSlide(); s.background = { color: DARK }
s.addText('Before you spray, ask why the leaf is damaged', { x: 0.7, y: 1.5, w: 8.6, h: 1.4, fontFace: F, fontSize: 36, bold: true, color: PAPER, margin: 0, valign: 'top', isTextBox: true })
s.addText('Decision support, not a laboratory test. Always confirm with an agriculture officer or a soil test.', { x: 0.7, y: 3.2, w: 8.0, h: 0.8, fontFace: F, fontSize: 16, color: 'DCE6DF', margin: 0, valign: 'top', isTextBox: true })
s.addText('Team Green Hydra  ·  Aethermind 2026', { x: 0.7, y: 4.8, w: 8.6, h: 0.4, fontFace: F, fontSize: 12, color: 'AFC2B6', margin: 0, isTextBox: true })

pres.writeFile({ fileName: ROOT + 'docs/AgroSentinel-pitch.pptx' }).then((f) => console.log('wrote', f))
