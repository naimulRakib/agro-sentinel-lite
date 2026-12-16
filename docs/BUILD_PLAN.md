# AgroSentinel: full build plan for Aethermind 2026 Demo Day

## Context

- **Event:** Aethermind 2026 (BUCC). The team is in Round 3, the build phase, which runs December 11 12:00 PM to December 20 11:59 PM. Demo Day is December 21: code freeze at 2:00 PM, then an 8-min demo, 5-min pitch and 5-min Q&A.
- **Repo:** `agro-sentinel-lite` holds the Round 1 static mockup: Next.js 16.1.6, React 19, Tailwind 4, `output: 'export'`. Last commits are dated December 5.
- **Goal:** turn the mockup into a complete working product. The concept is the same as GreenHydra (the earlier project, also called AgroSentinel): telling crop disease apart from pollution damage, for Bangladesh rice farmers. This plan adds features judges haven't seen.
- **Demo Day rubric:** working product 35%, business model 30%, AI integration 15% ("beyond a basic prompt wrapper"), real problem and SDG 10%, presentation 10%.

### Ground rules for the coding sessions (non-negotiable)
1. **No GreenHydra code gets copied.** Only its concepts, which are listed in the README of this repo, are reused. Every backend, database and AI file is written fresh, in this window, in small daily commits. Rule 5.3 disqualifies teams for "existing project / bulk-uploading pre-written code". Deleting the old repo doesn't hide copied code, and the plan won't be built around doing that.
2. **Commits:** each coding member pushes from their own GitHub account every day, December 14 to 20. No backdating, no `--date` tricks. The team should email the organizers today about two things:
   - Whether anyone pushed between December 11 and 13. If nobody did, at most 7 of the 10 days are possible.
   - The December 5 commits that briefly held engine code before it was removed. Disclosing this ourselves beats having a judge find it.
3. **README:** list every AI tool and outside API used (rule 7.2), and label any AI-generated images.
4. **Cleanup:** the partly-run `npm install` left `package-lock.json` modified. Run `git checkout package-lock.json` before starting.

---

## 1. Product: what a judge sees in 8 minutes

**Core loop (the GreenHydra concept, rebuilt):** a farmer photographs a sick rice leaf. The app returns a diagnosis with three scores: **disease (biotic)**, **chemical/smoke injury (abiotic)** and **heavy-metal stress**. It then gives a **spray / don't-spray decision** in Bangla, plus how to confirm it.

**New features, in priority order. P0 must ship; P1 should ship; P2 is stretch:**

| # | Feature | Why judges remember it | Pri |
|---|---|---|---|
| 1 | **Evidence fusion engine with "I'm not sure" (abstain)**: deterministic TypeScript combines vision output, 7-day wind exposure, water/soil history and community scans; abstains when evidence conflicts | The core AI-integration story: the LLM is one input, never the judge | P0 |
| 2 | **Explainable "Why?" panel**: waterfall chart of each signal's contribution, plus which safety overrides fired | Makes the AI auditable on stage | P0 |
| 3 | **Wind-plume replay map**: Leaflet map, factories as sources, a 168-hour wind slider animating the plume cone over the farm | Strongest visual moment in the demo | P0 |
| 4 | **Spray-safe window**: next-48-hour forecast of when spraying is safe (wind, rain, re-entry interval, drift from neighbours' spraying) | Practical, saves money, simple to explain | P1 |
| 5 | **Bangla voice**: tap-to-speak question (Web Speech API, `bn-BD`), verdict read aloud; text fallback | Accessibility for low-literacy farmers | P1 |
| 6 | **Pollution evidence report**: a one-click PDF with scan photo, exposure timeline, scores and a SHA-256 hash + QR that verifies on a `/verify/[hash]` page, for complaints to the Department of Environment (DoE) or claims | Nobody else will have this. It gives farmers leverage and links to the governance problem | P1 |
| 7 | **B2B dashboard** (agro-dealer / DAE / insurer role): heatmap of scans, outbreak alerts (5+ matching scans in 5 km in 7 days), "spray avoided" counter | This is the business model inside the product (30% of the score) | P0 |
| 8 | **Evaluation page**: run the engine on a labelled test set and show a confusion matrix, abstain rate and accuracy at the chosen threshold | Proves "beyond wrapper" with numbers | P1 |
| 9 | **Offline-first PWA**: scans are queued in IndexedDB when offline and replayed later | Matches rural reality | P2 |
| 10 | **Demo mode**: recorded vision and weather results for 3 scripted cases, so the demo runs without internet | Protects the 35% "working product" score | P0 |

**Update 2026-12-16:** a diagnosis cache and a per-step timing view were built (own code). SoilGrids was tried and rejected: its API took 7 s and returned empty values for most Bangladesh points, so it would make scans slow and flaky.

**Out of scope, to avoid spreading too thin:** GreenHydra's six-agent pipeline, RAG over pgvector, the diagnosis cache, and SoilGrids live calls. Feature 1 covers the substance of those. Mention RAG as future work.

---

## 2. Architecture

```
Browser (Next.js App Router pages, Tailwind, Leaflet, Web Speech)
   │  fetch / server actions
   ▼
Next.js route handlers (/app/api/**)  ── Node runtime, no static export
   ├─ lib/vision/      provider adapter (Gemini | Claude | fixture), Zod-validated JSON
   ├─ lib/weather/     Open-Meteo client (168 h past + 48 h forecast), cached in DB
   ├─ lib/engine/      pure TypeScript, no I/O, 100% unit-tested
   │    exposure.ts    wind-cone plume dose per factory per hour
   │    signals.ts     abiotic weighted signals
   │    metal.ts       heavy-metal layered score
   │    biotic.ts      vision score post-processing (weather support, caps)
   │    fuse.ts        overrides + compound stress + abstain + confidence band
   │    spraySafe.ts   48 h spray window
   │    explain.ts     contribution list for the "Why?" panel
   ├─ lib/report/      PDF (pdf-lib) + hash + QR (qrcode)
   └─ lib/db.ts        Prisma client
   ▼
SQLite (dev.db) via Prisma → later switch `provider` to postgresql (Supabase)
```

**Key design rule:** the engine is pure functions of (inputs) → (scores, verdict, trace). The vision model only proposes a disease candidate and symptom features. Final decisions and spray blocking always come from `fuse.ts`. That's what makes this "beyond a wrapper".

### Stack decisions
| Concern | Choice | Note |
|---|---|---|
| Framework | Next.js 16.1.6 (existing) | **Remove `output: 'export'`** in `next.config.ts`. Before writing code, read `node_modules/next/dist/docs/` (route handlers, `proxy.ts` instead of middleware, caching), per AGENTS.md |
| DB / ORM | **Prisma + SQLite** now | Use only portable types (no SQLite-only features). Store geo as lat/lng floats and do distance in TS (haversine), so the Postgres/Supabase switch is just `provider` + `DATABASE_URL`. Check the installed Prisma version's docs (v6 vs v7 setup differs) |
| Validation | Zod | All API inputs and all LLM outputs |
| Auth | Signed-cookie session (`jose`) + `bcryptjs`, roles `farmer` / `dealer` / `admin` | Keep the demo login `farmer1@gmail.com` / `12345678` as seeded users; add `dealer1@…` |
| Vision AI | Provider adapter. Default **Gemini 2.x Flash** (free tier); alternative **Claude** (`claude-sonnet-5-5` / `claude-haiku-5-5`) behind the same interface; `fixture` provider for demo mode and tests | One env var `VISION_PROVIDER` |
| Weather | Open-Meteo (free, no key): `past_days=7`, hourly `wind_speed_10m`, `wind_direction_10m`, `relative_humidity_2m`, `precipitation`, plus `forecast_days=2` | Cache per grid cell for 2 h |
| Map | `react-leaflet` + OpenStreetMap tiles, dynamic import (no SSR) | |
| Charts | Plain SVG/CSS bars (waterfall, confusion matrix) | No heavy chart lib |
| PDF / QR | `pdf-lib`, `qrcode` | Embed a Bangla font (Noto Sans Bengali, OFL) |
| Tests | Vitest for the engine and API; Playwright for one end-to-end demo flow | |
| Deploy | Vercel (Postgres needed in prod) **or** local laptop on Demo Day with SQLite + demo mode | Recommend the laptop as primary and Vercel as backup once Supabase is wired |

---

## 3. Data model (Prisma, `prisma/schema.prisma`)

- `User` (id, email, passwordHash, role, name, phone, district)
- `Farm` (id, userId, name, lat, lng, areaDecimal, irrigationSource: `canal|tubewell|river|rain`, canalContaminated bool, soilPh?, neighbourSameProblem bool)
- `Factory` (id, name, type: `brick_kiln|tannery|dyeing|textile|other`, lat, lng, baseLoad, coneDeg, activeMonths JSON)
- `ZoneRisk` (district, arsenicRisk `low|medium|high`, knownMetals JSON), seeded from published district-level arsenic survey categories
- `Disease` (id, nameEn, nameBn, pathogenType, symptomsBn, canMimicPollution bool, differentiatorBn, remedyBn): about 12 common Bangladesh rice diseases from BRRI extension material
- `WeatherCache` (gridCell, fetchedAt, hourlyJSON)
- `Scan` (id, userId, farmId, imagePath, createdAt, visionJSON, bioticScore, abioticScore, metalScore, primaryCause, secondaryCause, confidence, abstained bool, spraySuppressed bool, overrides JSON, trace JSON, verdictBn, remedyBn, consentShare bool, verifiedByOfficer bool)
- `SprayEvent` (farmId, at, product): for re-entry checks and neighbour drift
- `Survey` (farmId, weekIso, smokeSeen, waterColorChange, neighbourSprayed)
- `Alert` (type `outbreak|pollution`, district, lat, lng, radiusKm, count, createdAt)
- `Report` (scanId, sha256, createdAt)

**Seed** (`prisma/seed.ts`): 3 demo farms around Savar, Gazipur and Narayanganj; around 25 factories placed plausibly near those farms (marked as illustrative in the UI); 12 diseases; zone risks; and about 150 synthetic past scans. **The synthetic scans must be visibly labelled "demo data" in the dashboard**, because the Business and SDG claims need to stay honest.

Store images on the local filesystem (`/uploads`, gitignored), behind a storage interface so it can move to Supabase Storage later.

---

## 4. The engine: build these specs fresh, with tests

All thresholds go in `lib/engine/thresholds.ts`, one table with a comment citing the reason or source for each.

1. **Exposure (`exposure.ts`):** for each factory and each of the 168 hourly readings, compute the bearing from factory to farm. The plume heads downwind: `windFrom + 180°`. If the farm falls inside ±`coneDeg/2`, add `baseLoad × f(distance) × g(windSpeed) × alignment` (the past 168 hours only; never the forecast). Return the total dose, the top factory, and an hourly series (this feeds the map replay). Optional upgrade in the remaining time: a Pasquill-Gifford stability class from wind speed + daytime. Cite Turner, *Workbook of Atmospheric Dispersion Estimates* (EPA, 1970).
2. **Abiotic signals (`signals.ts`):** a weighted sum of plume dose (normalized), contaminated canal, smoke seen (survey), neighbour drift within 500 m in the last 6 h, repeated pattern (3+ abiotic-leaning scans on this farm in 30 days), and the vision model's `burn_pattern` feature. Clamp to 0–1.
3. **Heavy metal (`metal.ts`):** layered points: zone arsenic risk, farm flags (canal, low pH), scan history on the same farm over 90 days, survey evidence, and factory within 10 km (tannery/dyeing weighted higher). Map to severity `low|moderate|high|critical`.
4. **Biotic (`biotic.ts`):** the vision candidate's confidence, capped at 0.70 of the score. Add humidity/wet-day support. If the disease `canMimicPollution` and abiotic > 0.30, cap confidence at 0.65.
5. **Fuse (`fuse.ts`), the hard rules AI can't override:**
   - abiotic ≥ 0.60 → primary is abiotic, spray suppressed
   - metal is high or critical → spray suppressed; critical vetoes biotic
   - plume dose ≥ threshold → spray suppressed
   - **Abstain** if the top two scores are within 0.10 of each other, or the vision result says the image is invalid or not rice, or the top score is < 0.40. The answer becomes "not sure", plus a retake guide and a referral to the Sub-district (Upazila) Agriculture Officer
   - compound stress (second score ≥ 0.45) adds a warning
   - output: `VerdictInput` exactly as consumed by `app/components/ScanVerdict.tsx`, plus `trace[]`
6. **Spray-safe window (`spraySafe.ts`):** a per-hour flag over the next 48 hours: wind < 15 km/h, no rain > 5 mm within 24 h, re-entry ≥ 72 h since the last spray, and no suppression active.
7. **Vision contract (`lib/vision/schema.ts`):** the model returns JSON only: `{ is_rice_leaf, image_quality, candidates:[{disease_id, confidence}], features:{lesion_shape, burn_pattern_tip, interveinal_chlorosis, spores_visible, ...} }`. Validate with Zod. Retry once if it's malformed, then fall back to `{candidates:[], is_rice_leaf:null}`, which means abstain. The prompt includes the disease list from the DB, including each disease's `differentiatorBn` (light grounding, not full RAG).

**Tests (Vitest, in `lib/engine/__tests__/`):** at least 3 golden cases that match the current dashboard samples (kiln burn → abiotic + suppressed; humid blast → biotic; effluent canal → metal), plus abstain cases, plus bearing/cone edge cases (wrap at 0°/360°, calm wind).

**Evaluation (`scripts/eval.ts` → `/evaluate` page):** use a public Bangladesh rice-leaf dataset, for example **Dhan-Shomadhan** (Bangladeshi rice leaf disease images) or the **UCI/Kaggle Rice Leaf Diseases** set. Check licenses, and cite them in the README. Run around 60 images through the vision adapter offline and save the results as fixtures. Report accuracy, the abstain rate and a confusion matrix. Accuracy is reported for the disease class only. The pollution classes have no public labelled images, so say so plainly.

---

## 5. API routes (`app/api/**/route.ts`)

| Route | Purpose |
|---|---|
| `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/signup` | session cookie |
| `GET/POST /api/farms` | farmer's farms |
| `POST /api/scans` | multipart image + farmId → runs the pipeline → saves the scan → returns verdict + trace. Max 4.5 MB; images are resized on the client first |
| `GET /api/scans/:id` | result page data |
| `GET /api/exposure?farmId=` | hourly plume series + factories for the map |
| `GET /api/spray-window?farmId=` | 48 h window |
| `POST /api/surveys` | weekly survey |
| `POST /api/reports/:scanId` → PDF; `GET /api/verify/:hash` | evidence report |
| `GET /api/dealer/overview` | heatmap points, alerts, KPIs (dealer role only) |
| `POST /api/scans/:id/verify` | officer/dealer marks a diagnosis confirmed (feeds community weight) |

Pipeline inside `POST /api/scans`: fetch the farm, weather (cached), factories, history and survey in parallel → vision → engine → save → check outbreak alerts (async, never blocks).

---

## 6. UI pages (reuse existing design system)

Reuse `app/globals.css` tokens (`--biotic`, `--chem`, `--metal`, `container-x`, `eyebrow`, `section-title`), `AuthShell`, `Logo`, `ConditionTiles` and `ScanVerdict`. Replace `DemoLogin` (client-only) with a real login form.

- `/`: landing (existing). Add a "Try the demo" button that logs in as the demo user.
- `/login`, `/signup`: real auth
- `/dashboard` (farmer): live `ConditionTiles` from weather, spray-safe window strip, recent scans, a "New scan" button. Delete the hard-coded `SAMPLES` from `app/dashboard/page.tsx`
- `/scan`: camera/upload, client-side resize, Bangla progress steps ("ছবি দেখছি… বাতাস হিসাব করছি…"), then the result
- `/scan/[id]`: `ScanVerdict` + **Why? waterfall** + **plume replay map** + voice playback + "Download evidence report"
- `/farm/setup` + `/survey`: short Bangla forms
- `/dealer` (B2B): Leaflet heatmap, alerts list, KPIs (scans, sprays avoided, estimated BDT saved), CSV export
- `/evaluate`: confusion matrix + abstain stats
- `/verify/[hash]`: public report check

Language: Bangla first for farmer screens, English for dealer/judge screens. Add a header toggle to switch.

---

## 7. Day-by-day schedule (each day ends in a working, pushed state)

Roles: **A** = engine & AI, **B** = backend/DB/API, **C** = farmer UI, **D** = dealer UI + pitch. With fewer members, merge D into C. Every coder pushes every day.

| Day | A (engine/AI) | B (backend) | C (farmer UI) | D (B2B + biz) |
|---|---|---|---|---|
| **Dec 14** | thresholds + `exposure.ts` + tests | remove static export, Prisma + SQLite schema, seed v1 | real login/signup | lean canvas numbers, SDG metrics doc |
| **Dec 15** | `signals.ts`, `metal.ts` + tests | auth session, `/api/farms`, Open-Meteo client + cache | farm setup + survey forms | dealer page skeleton |
| **Dec 16** | vision adapter (Gemini + fixture), Zod schema, prompt | `/api/scans` pipeline, image storage | `/scan` upload + progress | dataset download + eval fixtures |
| **Dec 17** | `biotic.ts`, `fuse.ts`, abstain, `explain.ts` + golden tests | `/api/exposure`, `/api/spray-window` | `/scan/[id]` with ScanVerdict + Why panel | `/api/dealer/overview` + heatmap |
| **Dec 18** | `spraySafe.ts`, eval script | outbreak alerts, verify endpoint | plume replay map, voice in/out | KPIs, CSV export |
| **Dec 19** | Claude provider (optional), tuning on eval | evidence PDF + hash + `/verify` | live dashboard, Bangla polish | `/evaluate` page, pitch deck |
| **Dec 20** | edge-case hardening | demo mode fixtures, README (AI disclosure, data sources, licenses), Supabase migration dry-run (optional) | PWA offline queue (P2), mobile QA | 8-min demo script + rehearsal ×3 |
| **Dec 21** | polish only, 10:00–12:30. Freeze at 14:00 | | | |

**Cut order if behind:** P2 offline PWA → Claude provider → evaluate page → voice → PDF report. Never cut: scan → verdict → Why panel → map → dealer dashboard → demo mode.

---

## 8. Demo Day script (8 min)

1. 0:00 Problem in one sentence + a photo of kiln-burned rice.
2. 0:45 **Case 1, kiln burn:** scan → "Don't spray" → Why panel → plume replay shows the wind blowing from the kiln for 4 days.
3. 2:30 **Case 2, blast in humid week:** scan → biotic → spray-safe window says "tomorrow 7–10 AM".
4. 3:45 **Case 3, ambiguous photo:** the system **abstains**. Explain why that's a feature.
5. 4:30 Voice question in Bangla.
6. 5:15 Evidence report PDF → scan the QR on a phone → verify page.
7. 6:00 Switch to the dealer view: heatmap, outbreak alert, sprays avoided.
8. 7:00 Evaluate page numbers → close.

Then the 5-min pitch: market, revenue, SDG.

## 9. Business model and SDG (for the 30% + 10%)

- **Farmers: free** (and free forever for the basic scan).
- **Revenue:**
  - Agro-dealers/input companies pay a monthly subscription for the local outbreak dashboard and verified-referral leads.
  - Insurers and exporters pay per report or per API call for evidence reports and district residue-risk data.
  - NGO/DAE dashboard licenses.
- The team must put **sourced** numbers (BBS agricultural census, BRRI, DAE) in the deck. **Any statistic in the old README without a citation, such as "68% misdiagnosis", must be sourced or dropped.** Judges ask.
- **SDG targets:**
  - **2.4** (indicator 2.4.1, sustainable agriculture)
  - **3.9** (illness from hazardous chemicals/pollution)
  - **12.4** (chemicals management)
- **In-app metrics:** sprays avoided, estimated kg of pesticide avoided, evidence reports generated, verified diagnoses.

## 10. Tools and MCP servers for the coding sessions

- **Next.js docs in `node_modules/next/dist/docs/`.** Read these first (required by AGENTS.md).
- **Playwright MCP** (or `@playwright/test`): drive the demo flow end to end.
- **Context7 MCP** (optional): up-to-date Prisma / react-leaflet / pdf-lib docs.
- **Open source:** Prisma, Zod, jose, bcryptjs, react-leaflet + OSM, pdf-lib, qrcode, Noto Sans Bengali, Vitest. List all of them in the README with licenses.
- **Data:** Open-Meteo, a public rice-leaf dataset (cite it), published district-level arsenic survey categories (DPHE/BGS 2001). Factory locations are illustrative, and labelled so.

## Verification

1. `npm run test`: all engine unit tests and golden cases pass.
2. `npx prisma migrate reset && npm run seed`: a clean DB with demo data.
3. `npm run dev` → log in as the farmer → run the 3 demo cases with `VISION_PROVIDER=fixture`. Each case gives the expected verdict, map, Why panel and PDF.
4. Repeat with `VISION_PROVIDER=gemini` on a real photo.
5. Log in as the dealer → heatmap and alerts load.
6. Turn off the network → demo mode still completes all 3 cases.
7. `npm run build` passes with no type errors.
8. `git log --format='%ad %an' --date=short` shows commits from every member on each day.
