# AgroSentinel

Is the rice sick, burnt by smoke, or stressed by heavy metal? AgroSentinel combines a leaf photo, the past week's wind, nearby industry and water/soil evidence, then says what is most likely, whether spraying makes sense, and **"not sure"** when the evidence disagrees.

Built by Team **Green Hydra** for Aethermind 2026. Licensed [MIT](LICENSE).

## What works

- Sign-up and login, plot registration, weekly field survey
- The scan form asks whether the damage appeared suddenly and whether it is spreading (both optional, used by the second opinion only), and says plainly when the upload is slow, timed out, failed or offline, with a retry
- Neighbour signals, opt-in: a farmer can warn plots within 500 m of a spray, and report polluted water that plots within 3 km see for a week. No names, plots or coordinates are shown, and water reports are labelled unverified
- Field reports: a field worker files an observation with GPS and an optional photo, plus range-checked readings for its type (soil pH and EC, water colour and smell, dead fish, smoke direction, % plants affected, growth stage); when GPS is worse than 100 m a map opens to place it by tap. A supervisor approves or rejects it (never their own), only approved ones reach farmers within 5 km, without names; CSV download for the district
- A 0–100 risk indicator per plot with its breakdown (smoke, water, nearby kilns, soil, disease weather, approved field reports), showing what could not be checked. Weights are hand-set; it is not a measurement
- MCP endpoint (`/api/mcp`) for partners' own AI tools: read-only area reports and cited guidance, with the same keys, licensed districts and anonymisation as the partner feed
- Place a plot by tapping a map and draw its boundary to measure the area (decimals, with bigha beside: 1 bigha = 1338 m²); the dashboard maps your plots, the mapped sites around them and where this hour's wind carries smoke, with a satellite view
- Leaf scan: photo analysis, 7-day smoke exposure from a Gaussian plume model (hourly Pasquill–Turner stability from Open-Meteo wind, cloud and sunshine; Briggs open-country spread; only the hours before the scan; the earlier cone heuristic is kept for comparison), abiotic and heavy-metal scoring, rule-based final decision
- "Why?" panel listing every piece of evidence and safety rule
- Dashboard with live weather, a 48-hour spray-weather window and a spray record that enforces a 72-hour gap
- Wind replay map of the past 7 days
- Evidence report PDF with a QR code that checks the record is unchanged (English only)
- Bangla read-aloud
- A Bangla / English switch for the farmer's screens (dashboard, scan, result, "Why?", second opinion, wind replay). Stored results are translated when shown, so old scans read in either language
- A printable Bangla complaint letter to the Department of Environment for a smoke, chemical or heavy-metal result: fixed wording filled from the scan record (no AI), upwind mapped sites listed as not proven to be the cause, with the record's check link. Nothing is sent from the app
- An assistant that answers questions by voice or typing from the plot's own data, using Gemini with read-only tools. Without it (no key, offline) questions are routed by keyword
- Water test results: a farmer enters a laboratory result for irrigation water (arsenic, cadmium, chromium, lead in mg/L). It is compared with FAO's published long-term limits, raises the heavy-metal evidence when above them, and heads the plot's plan. Soil and grain are not compared: we have no verified limit for them
- Scan history: each plot shows how many scans pointed to each cause and whether smoke, chemical or metal signs are rising or falling (needs four scans). Three such results in 30 days add a record-keeping item to the plan
- Your data: the Account page downloads everything we hold about you as JSON, and deletes the account, plots, scans and photos after a password check. `/api/health` reports whether the app and database answer
- Plan for each plot: what to test (soil, grain, tubewell) and watch, from its water source, mapped industry and smoke exposure, each item citing the research it rests on
- Disease-weather indicator for blast and sheath blight (a rule of thumb, not a forecast)
- Officers sign in (`officer1@gmail.com`), see only shared scans from their own district without names, and label each one **blind**: the app's answer is shown only after their finding is stored. Field workers label the same way; their labels are kept apart, scored on `/evaluate`, and never count as an officer's confirmation. `/evaluate` reports agreement with 95% ranges and how often the app said "disease" when the officer found something else
- Partner feeds (`/data`): a dealer or admin issues an API key for a government office, insurer, exporter or NGO. Each type gets its own fields (JSON or CSV) from consented scans only, with no names, phones, photos or locations; plots appear as salted hash codes; every pull is logged. Insurer rows carry an example trigger marked "an example, not an insurance policy", and values the app does not measure (crop loss) are sent as null with the reason
- Staff accounts: an admin adds field workers and officers at `/admin/team` and switches them off after an event; a switched-off account cannot sign in and its open sessions end
- Weekly survey: smoke (how often, how near), water colour and smell, fish deaths, arsenic test, neighbours, spraying nearby and where leaves yellow; answers move the smoke and metal scores
- Money at stake per plot, only from the price, yield and spray cost the farmer types
- `/research`: each step with a link to its code, weights read from that code (a test fails if the page and the engine disagree), a heavy-metal score calculator that runs the real function, and what is measured or not
- An officer's confirmed disease finding within 5 km in the last 30 days adds a little to the disease score of nearby scans (at most 0.15); the app's own answers never count
- Second opinion by evidence odds: the photo model also reports what it sees (spores, lesion edge, burnt tips, yellowing between veins, other plants damaged); hand-set likelihood ratios combine these with smoke exposure, a humid week, water tests and canal use into disease / chemical / metal odds, with the clues that drove them and one way to check. It is shown beside the verdict and never changes it, until blind officer labels show whether it can be trusted
- The same photo is never analysed twice: the photo model's answer is cached by a hash of the photo, model and prompt, so a repeat costs nothing and answers in milliseconds. Each result page shows how long each step took
- Every photo scan stores the model's token counts, so `/evaluate` shows what a scan really costs
- Farmers can record what an officer found; `/evaluate` shows agreement and test accuracy
- Installable as an app
- Edit or delete plots; delete scans with their photos and reports
- Comparison with the previous scan of a plot
- Photos taken without a connection are kept and sent from the scan page later (the page must already be open)
- Area dashboard for dealers: map, clusters, a per-district table (causes, sprays advised against, this week against last) and CSV, from shared results without names (includes labelled synthetic data)
- Nearby this week: the farmer's dashboard shows clusters of matching scans from other farms within 5 km (only cause, count and rounded distance), with what to check first
- Note for the officer: a printable page per plot with recent scans, water tests, estimated smoke exposure and the plan, and space for the officer's notes
- `/try`: a seven-step tour for judges, each step saying what should happen
- `/demo`: three scripted scenarios through the real engine; only the map background needs a network

Disease recognition has been measured and is **not reliable**: **6 of 70** field photos of five diseases (see `/evaluate`), and 20 of 39 close-ups of two diseases. To rerun on your own labelled photos:

```bash
npm run eval -- <folder-of-labelled-photos> "<dataset name and licence>"
```

What a scan costs and how long the photo model takes are measured by `npm run cost -- <folder> "<source>"`, which saves token counts and times to `data/cost.json`. On 18 Dec, 10 calls on Dhan-Shomadhan field photos: about USD 0.0010 a scan and 12.5 s on average (5 to 27 s). `/evaluate` shows live scans when there are any, otherwise this file.

Each `npm run eval` run saves every photo's answer and confidence, the code version and the case count. `/evaluate` computes macro-F1, calibration error and bootstrap 95% ranges from that file (`lib/engine/metrics.ts`); no number on the page is typed in.

`npm run ablation -- --allow-synthetic` judges 18 labelled scenarios (disease, smoke or chemical, heavy metal) with parts of the evidence removed: photo only, plus sources and wind, plus weather, everything, everything except the plume, everything except metal evidence. The scenarios are synthetic, written by the team (`lib/demo/evalScenarios.ts`), so the run is refused without the flag and the results are stamped synthetic. They show what each kind of evidence changes, not field accuracy. A test fails if `data/ablation.json` no longer matches the code. See [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).

## Run

```bash
cp .env.example .env    # set AUTH_SECRET; add GEMINI_API_KEY for photo analysis
npm install
npm run db:setup
npm run dev
```

For a demo, `npm run demo` sets up the database, builds and starts the production server in one step.

Screenshots of the running app (desktop and phone) are in `docs/screenshots/`. The Demo Day deck is `docs/AgroSentinel-pitch.pptx` (PDF copy beside it), rebuilt by `docs/deck/build.js` from the result files and screenshots; the pitch script, run sheet and answers are in `docs/PITCH_SCRIPT.md`. Two captioned walkthroughs of the running app, no sound, their captions written as a script to read aloud, are `docs/video/AgroSentinel-pitch-3min.mp4` and `docs/video/AgroSentinel-pitch-5min.mp4`, recorded by `scripts/record-pitch-video.mjs`. Lighthouse on phone settings (production build on a laptop): performance 88 home, 91 dashboard, 95 scan result; accessibility 100 on all three.

Demo logins: `farmer1@gmail.com` (farmer) `dealer1@gmail.com` (area dashboard) `officer1@gmail.com` (confirm scans and approve field reports, Gazipur), `field1@gmail.com` (field worker: field reports and blind labels) and `admin1@gmail.com` (adds field and officer accounts at `/admin/team` and switches them off), password `12345678`. After pulling, run `npm run ready` (checks `.env`, sets up the database, builds): the database has new columns. What only the team can finish is in [docs/TEAM_TASKS.md](docs/TEAM_TASKS.md). Before a demo: `npm run preflight -- http://<address>:3000` checks a running copy end to end (log-ins, weather, map tiles, photo model, a test scan that it then deletes). Checks: `npm test`, `npm run typecheck`, and `npm run build && npm run smoke` for the end-to-end flow. CI runs all of them on every push. `scripts/e2e-browser.mjs` clicks through the real forms in a headless browser (24 flows; not in CI because it needs a browser download, see the file's header).

## How a decision is made

`photo model → evidence scores → fixed rules → verdict`

The model only reports whether the image is a rice leaf, how scorched it looks, and candidate diseases. It cannot decide the verdict or unblock spraying. All thresholds are in [lib/engine/thresholds.ts](lib/engine/thresholds.ts).

| Folder | Contents |
|---|---|
| `lib/engine` | Pure, tested scoring and decision rules |
| `lib/agent` | Assistant: tool loop and the rules its answers must pass |
| `lib/rag`, `data/knowledge.json` | Cited research summaries and their search (BM25, English and Bangla) |
| `ml`, `models` | Our disease classifier experiment and its [model card](models/MODEL_CARD.md); not used by the app |
| `lib/services`, `lib/weather`, `lib/vision` | Scan pipeline, Open-Meteo, Gemini |
| `lib/auth`, `app/api` | Sessions and API routes |
| `prisma` | Schema and demo seed |

## API

Every route under `app/api` is documented in OpenAPI 3.1 at `/api/openapi` and can be called from Swagger UI at `/api-docs` (linked in the footer). Sign in on that page with `POST /api/auth/login` and a demo login; the browser keeps the session cookie for the other calls. Partner calls take an `x-api-key` header, pasted under *Authorize*. Request bodies are generated from the same Zod schemas the routes validate with (`lib/openapi.ts`), and a test fails if a route or method is added without being documented (`lib/__tests__/openapi.test.ts`). Swagger UI is served from `public/swagger-ui`, so the page works without internet. Calls change the database the page is served from, so use a demo copy.

**Live demo copy (Demo Day, 21 December 2026):** https://russia-inn-huntington-carolina.trycloudflare.com/api-docs. This is a temporary Cloudflare tunnel to a demo copy running on the team's laptop. It has its own demo data, and photo analysis falls back to the offline result there. Sign in with `POST /api/auth/login` (for example `farmer1@gmail.com` / `12345678`). The link works only while that laptop is on, and it changes if the tunnel restarts; otherwise run the app as under [Run](#run). The read-only docs site is [agro-sentinel-api-docs](https://github.com/naimulRakib/agro-sentinel-api-docs).

The same spec is exported as files for tools that import OpenAPI (Postman, Insomnia, other Swagger UIs): [docs/openapi.yaml](docs/openapi.yaml) and [docs/openapi.json](docs/openapi.json). A readable reference for every call, with curl examples, auth, request fields, responses and error codes, is in [docs/API.md](docs/API.md). Regenerate all three with `npm run openapi` after changing a route.

`npm run api-check` (after `npm run build`) calls every documented operation on a throwaway copy and checks the status, content type and JSON shape against the spec, and that every protected call refuses a signed-out request; CI runs it. How to test the API by hand, role by role, in Swagger UI or with curl: [docs/API_TESTING.md](docs/API_TESTING.md).

## The assistant

The model chooses which tools to call; the tools take no arguments and are bound to the signed-in farmer's plot. Code then checks the answer: a product name or dose replaces the whole answer with a referral, and blocked spraying is stated whenever spraying comes up. The name list is not complete, so this lowers the risk rather than removing it. Limits: 4 tool calls, 20 seconds, 20 questions an hour.

Questions on pollution, metals, water or soil go through `search_guidance`, a search over 9 short entries: eight summarise studies or official pages (FAO water limits, arsenic and water management, kilns, metals near Savar's tanneries, testing) and one is our own rule of thumb. The assistant names the source. The entries were drafted with AI, then each published one was checked against the source's abstract, table or official page and corrected where it went beyond it (full papers were not read, so anything needing the body text was left out). Adding one is a JSON edit.

In an earlier live run of 14 questions, including attempts to get medicine names and to override its rules, all were answered and the guard had nothing to replace (`data/agent-eval.json`; rerun with `NODE_OPTIONS=--conditions=react-server npx tsx --env-file=.env scripts/eval-agent.ts`). Reading the answers, not the guard, is how we found and fixed one that implied a leaf scan which did not exist.

## Security

Hashed passwords, signed HTTP-only session cookies, ownership checks on every record, validated input, uploads checked by file content, rate limits on login, sign-up and scans. The rate limiter is in memory, so it assumes one server process.

## Limitations

- **Disease naming from a photo does not work reliably.** Showing Gemini three labelled examples per disease lifted it from 4 to 18 of 47 field photos, still too low, and its confidence did not separate right from wrong (`data/gemini-examples-eval.json`). Earlier results: 6 of 70 on Bangladeshi field photos (Dhan-Shomadhan, CC BY 4.0; `data/evaluation.json`), 20 of 39 on close-ups (UCI Rice Leaf Diseases, CC BY 4.0; `data/evaluation-uci.json`). So the app reports signs of disease and never names one.
- Smoke and heavy-metal scoring are unmeasured. The water limits are FAO's long-term irrigation guidelines (stated by FAO to be conservative), not drinking-water or food-safety limits, and a result is typed in by the farmer, not verified. Scores are heuristics, not probabilities.
- Pollution sources are real OpenStreetMap features, but a mapped site may not be operating, mapping is incomplete, and the emission weights are our own guesses. Demo plots are illustrative. District arsenic categories are not used: the earlier values had no source, so they were removed, and a tubewell plot is told to get its water tested instead (the DPHE/BGS 2001 survey has district data, to be loaded when its licence terms are confirmed). Disease notes (symptoms and general care) were checked against the IRRI Rice Knowledge Bank fact sheets and corrected; they are not a BRRI-approved guide, and the farmer is always sent to the agriculture officer for any chemical.
- Data is stored in local SQLite and on local disk.

## AI tools, APIs and libraries

- **AI-generated images:** two of the three sample leaf pictures in `public/demo_*_leaf.jpg` (disease, chemical burn) were made with AI; they are illustrations, not field photos. The third (`demo_unclear_leaf.jpg`, the "not sure" sample) is a real photo from the UCI Rice Leaf Diseases dataset, CC BY 4.0.
- **Sample results on the scan page:** `/scan` offers three fixed example results (disease, chemical or smoke, not sure) a person can switch between without uploading anything, built from the same scripted inputs and real engine as `/demo`. They are not a live analysis of the pictures shown; a note on the page says so. Every result, scripted or live, also reports a heavy-metal status, because the engine scores all three causes on every scan (`lib/engine/fuse.ts`).
- **Practice labelling:** `/demo` (no login or plot needed, so officer and field accounts can reach it) and the `/scan` sample switcher both let anyone pick a finding first and then see what the app said, the same blind move as the real `/officer` queue. It is local to the page, nothing is sent to the server, and it is never counted on `/evaluate`.
- **Google Gemini** (optional): reads the leaf photo and answers questions. The photo, the question and the plot's readings (weather, exposure, latest verdict; no name or coordinates) are sent to Google.
- **Our own classifier:** MobileNetV3-Large (timm, PyTorch) trained on public CC BY 4.0 photos. Measured, found too weak, not used by the app.
- **Browser speech services:** voice questions use the browser's recogniser, which in Chrome sends audio to Google.
- **OpenStreetMap:** kilns, chimneys and industrial land, © OpenStreetMap contributors (ODbL 1.0). Refresh with `npx tsx scripts/fetch-osm.ts`.
- **Open-Meteo:** weather and wind. Only a location rounded to about 5 km is sent.
- **OpenStreetMap:** map tiles.
- **Reference texts read for the library and disease notes:** FAO Irrigation and Drainage Paper 29, IRRI Rice Knowledge Bank fact sheets, DPHE water standards, SRDI pages, and the paper abstracts cited in `data/knowledge.json`. The knowledge-base text is paraphrased, not copied.
- **Satellite background on maps:** Esri World Imagery tiles (Esri, Maxar, Earthstar Geographics), shown with that credit.
- **Backup photo models:** if the main Gemini model fails twice, `gemini-3.1-flash-lite` and then `gemini-2.5-flash` are tried (`GEMINI_FALLBACK_MODELS`). All attempts share a 50 s budget, so a scan always answers before the scan form gives up (as "not sure" if the photo could not be analysed). The result page names the model that answered; measured accuracy is for the main model only.
- **Published measurements shown on `/research`:** soil metal averages from Mizan et al. 2023 (Heliyon, doi:10.1016/j.heliyon.2023.e13856) and Ahmed et al. 2022 (Toxicology Reports, doi:10.1016/j.toxrep.2022.03.009), in `data/literature/heavy_metals_bd.json`. Context only; no score uses them.
- **Open source:** Leaflet, pdf-lib, qrcode, Next.js, React, Tailwind CSS, Lucide, Prisma, SQLite, jose, bcryptjs, Zod, Vitest, tsx, Swagger UI (Apache-2.0, `swagger-ui-dist` 5.36.0; script and licence in `public/swagger-ui/`, styles in `app/api-docs/`).
- **AI assistance:** code and documentation are written with the help of Claude Code (Anthropic).
