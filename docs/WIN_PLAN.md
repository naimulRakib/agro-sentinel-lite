# Plan to win: what to take from REBUILD-SPEC.md

`REBUILD-SPEC.md` describes the earlier GreenHydra build (Supabase, 45-question survey, Gaussian plume,
evidence fusion, field team, partner feeds). This repo already does the core loop. This plan picks the
spec ideas that move the judging score most in the days left, and builds them in this repo's own code
and stack (Next.js + Prisma/SQLite, pure engine in `lib/engine`). Nothing is copied.

Rubric: working product 35%, business model 30%, AI integration 15%, problem/SDG 10%, presentation 10%.

## Gap check: spec against this repo

| Spec idea | Here today | Take it? |
|---|---|---|
| Partner data feeds with API keys, per buyer type, export log (spec 9 `/data`) | Dealer dashboard + CSV only | **Yes, A.** It is the revenue product made real (30%) |
| Gaussian plume, Pasquill stability, Briggs σ (spec 6.2) | Wind-cone heuristic | **Yes, B.** Published physics instead of a guess (15%) |
| Evidence fusion with likelihood ratios, shown as a second opinion (spec 6.7) | Rule-based fusion only | **Yes, C.** Shows reasoning beyond the model (15%) |
| Blind labelling: officer labels before seeing the verdict (spec 10) | Officer sees the verdict first | **Yes, D.** Makes the labels honest |
| Richer weekly survey feeding the scores (spec 7, 6.3) | 3 yes/no questions | **Yes, E,** about 10 high-signal questions, not 45 |
| Crop value at stake in taka (spec 9 loss estimate) | None | **Yes, F,** from farmer-entered numbers only |
| `/research` page: pipeline linked to code, measured vs not measured, drift test (spec 9) | `/evaluate` only | **Yes, H** |
| Eval with confidence intervals, FP_biotic, abstain rate (spec 11) | Accuracy, abstain, matrix | **Yes, I** |
| Published heavy-metal site data vs WHO/FAO limits (spec 4.3) | None | **Maybe, G,** only for numbers checked against the papers |
| Supabase/PostGIS, pgvector RAG, MCP server, satellite water, field-observation app | — | **No.** Big, risky, and not worth points this week |
| SoilGrids pH | Tried Dec 16: 7 s and empty for most points | **No** |

## Progress (Dec 16)

Done and pushed, CI green: **D** blind labelling, **I** 95% ranges, **A** partner feeds, **B** Gaussian plume, **C** second opinion. E, F and H done too (survey v2, money at stake, `/research`). Deck (13 slides, checked by rendering in Keynote), demo script and screenshots refreshed. **G** done on `/research` with 7 rows from Mizan 2023 and Ahmed 2022, read from their tables; the third paper (Rahman et al. 2012, doi:10.3390/app2030584) is left out because the publisher refused automated access, so a teammate can open it in a browser and add its rows. Live demo walked through end to end over the network address.

## Round 2 (added Dec 16, after A–I)

| Item | Score it lifts | Done when |
|---|---|---|
| J Bangla complaint letter from a scan | Problem 10%, product 35% | Prints on one page; only for pollution results; accuses no one (done) |
| K Bangla / English switch for the farmer's screens | Product 35% | Dashboard, scan, result, Why panel and second opinion read fully in either language (done; weekly survey, plot forms and account pages keep their two-language labels) |

## Round 3 (added Dec 16)

Done: **L** Bangla on sign-in, survey, plot, water test and account screens; **M** browser flows for the letter and the language switch (20 in all); **N** demo script, two screenshots and one deck slide (13 slides). No further features are planned: the rest is team items and fixes from rehearsal.

## Round 4: remaining REBUILD-SPEC features (added Dec 16)

Each item ships only when types, tests, build, smoke and browser flows pass. `main` stays demo-ready.

| Item | What | Done when |
|---|---|---|
| P | Place a plot by tapping a map; draw its boundary to measure area | Area from polygon unit-tested; form still works without the map |
| Q | Dashboard map: plots, mapped sources within 15 km, cones for the current wind, satellite view | Loads at 390 px; legend; no new console errors |
| R | Slow / offline / server-error messages with retry; "appeared suddenly?" and "spreading?" in the second opinion | Unit tests for the two new channels |
| S | Opt-in neighbour spray warning; water pollution reports and nearby alerts | No names or coordinates shown to other farmers |
| T | Field reports with GPS and photo, supervisor approval, CSV | Only approved reports reach farmers; role checks in smoke |
| U | Plot risk score 0–100 with its breakdown, labelled an indicator | Unit tests for every part |
| V | MCP endpoint with read-only tools for the signed-in key | Refuses without a key; smoke checks |

Not taking: Supabase/PostGIS and pgvector (a rewrite with no visible gain), satellite water (no data source), SoilGrids (too slow), the 45-question survey (too long).

**Done Dec 16: P to V are all built, pushed and checked** (154 unit tests, 123 smoke checks, 24 browser flows). Limits to state if asked:
- The risk indicator's weights are hand-set and unvalidated.
- Neighbour and water alerts have only been tried with test accounts; nobody has used them in a real area.
- Field reports have one demo field worker; there is no screen for creating more.
- The MCP endpoint was checked with the official MCP client library on a fresh install; not yet with a partner's own assistant.
- The new Bangla wording has not had a second reader.

## Round 5: closing the REBUILD-SPEC gaps (planned Dec 17)

Checked section by section against REBUILD-SPEC.md on Dec 17. Everything in the spec's core loop is built:
sign-in and roles, plots drawn on a map, cached weather, the weekly survey, the Gaussian plume with stability
classes, the three scores, hard spray rules, the shadow second opinion, the scan screen with its three error
states, blind officer labels, field reports, partner feeds, `/research`, `/evaluate` and MCP.

What is still open, ranked by what it adds to the score:

| # | Spec | Gap today | Work | Rubric | Done when |
|---|---|---|---|---|---|
| A | §14 | No pre-show check of a running copy | `scripts/preflight.mjs <url>`: health, log in as each demo role, dashboard and maps load, one scan returns a verdict, PDF and verify page work, map tiles reachable, Gemini key answers; prints a pass/fail list | Product 35% | Run against the demo laptop; fails loudly when the server, key or Wi-Fi is missing |
| B | §8, §13.11 | The dashboard never says how old the weather is; a reading up to 12 h old can show as current | "Weather updated 14:05" in Dhaka time, date added when not today; a clear notice when the cached reading is old | Product | Unit test for the label; smoke check sees the text |
| C | §6.4 | One photo model, two tries; if it is down the scan says "not sure" | Fallback model list (`GEMINI_FALLBACK_MODELS`), logged in "how this result was made" | Product, AI 15% | Test with a stub that fails the first model |
| D | §13 | No audit against the spec's 13 known bugs | Go through all 13; a test for each one that applies (forecast hours excluded, km/h vs m/s, dose not hours, metal not double-counted, undetermined not saved as a disease, own verdicts never read back, export auth) | Product | One named test per applicable bug |
| E | §11 | `/evaluate` has accuracy, officer agreement and 95% ranges only | `lib/engine/metrics.ts`: macro-F1, wrong "disease" calls, abstain rate, selective accuracy, calibration error, confusion matrix, bootstrap ranges. Ablation run (photo only, + plume, + weather, full, full minus plume, full minus metal) on the labelled photo sets. Each result file records commit and case count; synthetic rows refused without a flag | AI 15% | Numbers on `/evaluate` come from `npm run eval`; nothing typed by hand |
| F | §9 | `/research` shows weights but has no calculator and no drift test | A heavy-metal calculator using the engine's own function, and a test that fails if the page's numbers drift from the code | AI, Presentation | Test fails on a changed weight |
| G | §6.5 | Officer-confirmed nearby cases are not used | +0.05 disease support per officer-confirmed disease case within 5 km in 30 days (max 0.15). Human-verified only, never the app's own verdicts | AI | Unit tests, including that unverified scans add nothing |
| H | §1, §10 | Field workers cannot label scans blind; staff can only be made by editing the database | Field workers label shared scans in their district blind (as officers do); an admin page to create field and officer accounts and to switch them off after the event (§14) | Business 30%, Product | Smoke: a worker labels blind; a switched-off account cannot log in |
| I | §10 | Field reports have no measurements and need GPS | Measurements per category (water colour, odour, fish kill; soil pH and EC; smoke direction; % plants affected; growth stage); tap the map when GPS is worse than 100 m | Product | Values validated by range; browser flow |
| J | §9 | `/data` lacks the insurer example | An example trigger for insurers, labelled "an example, not an insurance policy"; unmeasured fields shown as null with the reason | Business | Smoke: the example carries its label |
| K | §3, §9 | Area only in decimals | Show bigha beside decimals (1 bigha = 1338 m²) | Product | Unit test |
| L | §12 | Lighthouse targets never measured | Lighthouse on phone settings for home, dashboard, scan result; fix until accessibility ≥ 95 and performance ≥ 85 where possible | Product | Scores recorded in this file |

Not taking from the spec, and why:
- Supabase, PostGIS, row-level security, pgvector search: a rewrite of working storage, nothing a judge would see. The rule they protect (each farmer sees only their own rows) is already enforced in code and checked by smoke tests.
- SoilGrids pH (slow, often times out), satellite water (no data source), the grid diagnosis cache (we already reuse results for an identical photo).
- The 45-question survey and the survey gate before scanning: too long for a farmer, and new answers the engine does not use would be noise.
- A "Farm Health Index" from past scans: it would rank the plot by the app's own unverified verdicts, which spec rule 4 forbids as evidence. The risk indicator covers the same need from outside evidence.
- `/ecogrid` and `/slide` pages: no clear user need.

**Dec 17 done:** A, B, C and D are built, tested and pushed. The bug audit found and fixed two real problems:
- A plot's earlier scans with high smoke or metal scores added points to its next scan, so the app was confirming its own guesses (spec bug 1). Only a person's finding counts now: an officer's label, or the officer or lab result the farmer entered.
- Critical metal risk removed "disease" from the answer even when the photo showed disease. Spec rule R2: both are now reported, and spraying stays blocked.

**Dec 18 done:** E, F and G are built, tested and pushed.
- E: `lib/engine/metrics.ts` (macro-F1, wrong "disease" calls, abstain rate, selective accuracy, calibration error, confusion matrix, seeded bootstrap ranges). `npm run ablation -- --allow-synthetic` on 18 synthetic scenarios: everything gives 11 of 18 right, 6 "not sure", 0 wrong "disease" calls; photo only gives 5 of 18. `npm run eval` now saves per-photo confidence, so the next real run reports calibration error.
- F: `/research` tables come from `lib/research/weights.ts`, and a drift test runs the engine on each row. A heavy-metal calculator on the page calls `scoreMetal` itself.
- G: officer-confirmed disease within 5 km and 30 days adds 0.05 a case to the disease score (at most 0.15), only on top of a photo finding.

**Dec 19 done:** H, I, J, K and L are built, tested and pushed.
- H: field workers label shared scans blind, stored apart from officers' labels (scored on `/evaluate`, never used as evidence or shown as a confirmation). `/admin/team` (demo `admin1@gmail.com`) adds field and officer accounts and switches them off; a switched-off account cannot sign in and its open sessions end.
- I: field reports take range-checked measurements per category; when GPS is worse than 100 m or fails, a map opens to place the report, and the report records GPS, map or typed.
- J: insurer rows carry `example_trigger` with "an example, not an insurance policy" on every row, and `crop_loss_pct: null` with the reason; `/data` explains it with a made-up sample row.
- K: bigha beside decimals on the plot form, map measurement, officer note and complaint letter.
- L: Lighthouse 12, phone settings (simulated slow 4G), production build on the laptop, run 17 Dec (the Dec 19 item was done early):

| Page | Performance | Accessibility | Best practices |
|---|---|---|---|
| Home | 88 (was 76: hero image now 93 KB instead of 709 KB, preloaded) | 100 | 100 |
| Dashboard (farmer) | 91 | 100 | 100 |
| Scan result | 95 | 100 | 96 (photo 404 in the test copy only, which had an empty upload folder) |

**Dec 20 items done (on 18 Dec):** docs, deck, screenshots and preflight from the final build. **Feature freeze is now in effect: fixes only.**
- Found and fixed while refreshing: (1) the deck quoted a measured cost from `/evaluate`, but the measurement lived only on scan rows, so a fresh demo database showed none. `npm run cost` now saves it to `data/cost.json` and `/evaluate` shows it. (2) The photo model is slower than on Dec 16 (12.5 s average, up to 27 s), and in the worst case the photo step could outlast the scan form's 65 s limit; all attempts now share a 50 s budget.
- Deck: 15 slides, new "The photo alone is not enough" slide from `data/ablation.json` (marked synthetic), cost and time from `data/cost.json`, insurer example, field workers' labels. Built by `docs/deck/build.js`; checked by rendering in Keynote. Keynote shows imported native charts as blank, so the bars are drawn as shapes.
- Screenshots refreshed from a seeded copy of the demo database, plus new ones for the calculator, ablation, insurer example, team page and field report.
- Preflight: every check passes, including the new admin log-in; the test scan was deleted afterwards.
- Left for the team: `npm run db:setup` on the demo laptop after pulling; preflight there and at the venue; rehearsals; interview answers into the business slide.

**Dec 19 check:** clean clone of the pushed code installs, seeds, passes 217 tests and builds. Final demo check on a copy of the demo database at the Wi-Fi address: every preflight check passed (five role log-ins, weather, both tile sets, main and backup photo models, a live-analysed test scan in 3.8 s, PDF report; the test scan was deleted). `npm run ready` added for the demo laptop; what only the team can finish is in `docs/TEAM_TASKS.md`.

Schedule (build ends Dec 20, 11:59 PM; code freeze Dec 21, 2 PM):

| Day | Build | Team, in parallel |
|---|---|---|
| Wed Dec 17 | A preflight, B weather time, C fallback model, D bug audit | Pull `main` onto the demo laptop and run `npm run demo`; Bangla review of the farmer screens and letter |
| Thu Dec 18 | E metrics and ablation, F calculator and drift test, G verified nearby cases | 5 farmer and 5 dealer interviews; find the DoE office address for the letter |
| Fri Dec 19 | H staff and blind labelling by field workers, I field measurements, J insurer example, K bigha, L Lighthouse | Phone test over mobile data: camera, microphone, QR, maps; first full rehearsal |
| Sat Dec 20 | Morning: README, `/research`, demo script, deck and screenshots from the final build. **Noon: feature freeze.** Afternoon: preflight on the demo laptop, fixes only | Rehearsals 2 and 3; put interview findings into the business slide |
| Sun Dec 21 | Fixes only until the 2 PM freeze; preflight before going on stage | Demo |

Rules for every item: types, unit tests, build, smoke and browser flows pass before it is pushed; farmer
screens in Bangla and English; nothing measured is invented, and anything estimated says so.

If behind, drop in this order: K, J, I, L, H. Never drop A, B, C or D: they protect the live demo.

## Build order

| Day | Item | Score it lifts | Done when |
|---|---|---|---|
| Dec 16 | D Blind officer labelling: the verdict is hidden until the officer saves a finding; add "healthy" and "can't tell" plus how they checked (field look, lab test) | AI 15%, product 35% | Smoke checks show the verdict is absent before the label and present after |
| Dec 16 | I Eval upgrade: bootstrap 95% intervals, false "disease" calls on non-disease, abstain rate | AI 15% | Unit tests; `/evaluate` shows intervals |
| Dec 16–17 | A Partner feeds: `DataBuyer` table with hashed API keys, buyer types (government, insurer, exporter, NGO), `/api/partner/feed` JSON/CSV, consented scans only, no names, phones or coordinates, plot ids hashed, every export logged; `/data` page explaining each feed and its price slot | Business 30% | Privacy test: the feed never contains a name, phone, coordinate or unconsented scan |
| Dec 17 | B Gaussian plume: stability from wind, cloud and sunshine (Open-Meteo `cloud_cover`, `shortwave_radiation`), Briggs rural σ, dose → exposure index; old cone kept only for comparison | AI 15% | Tests: upwind = 0, forecast hours ignored, stability table, reference dose; demo cases still give the expected verdicts |
| Dec 17 | C Evidence fusion second opinion: the photo model also reports visible features (spores, margin type, tip burn, interveinal yellowing, other plants damaged); likelihood ratios give disease / chemical / metal odds; shown beside the verdict, never changes it | AI 15% | Tests: no evidence → "uncertain"; each channel moves the right way |
| Dec 18 | E Weekly survey v2: smoke frequency, source, distance; water colour, odour, fish kill; arsenic test result; neighbours with the same problem; pesticide this week; where yellowing starts | Product 35% | Survey answers change the smoke and metal scores in tests |
| Dec 18 | F Crop at stake: farmer enters price per maund and expected yield; the plot shows crop value and the cost of a spray that was advised against | Business 30% | Numbers only from farmer input, labelled so |
| Dec 18 | H `/research`: each pipeline step links to its code on GitHub; measured vs not measured table; a test fails if the page's weights drift from the code | AI 15%, presentation 10% | Drift test passes |
| Dec 19 | G Heavy-metal literature layer, only if each number is checked against the paper | Problem 10% | Every row has a DOI and a checked value |
| Dec 19 | Refresh `DEMO_SCRIPT.md`, deck (partner feed, plume, second opinion), screenshots; full regression (tests, smoke, browser flows, accessibility) | Presentation 10% | All checks green |
| Dec 20 | Fixes from rehearsal only | | |
| Dec 21 | Polish until 12:30; freeze 14:00 | | |

Cut order if time runs short: G, then F, then H. Never cut A, B or D.

## Demo story after this plan (8 minutes)

1. Kiln case: scan → "don't spray" → plume with stability class and hours exposed → second opinion agrees.
2. Blast case: disease signs, spray-safe window.
3. Ambiguous photo: the rules say "not sure"; the second opinion leans to chemical and says how to check (weeds on the smoke side). Two methods, shown side by side, neither overclaiming.
4. Officer labels a scan blind, then sees the app's answer; `/evaluate` counts it.
5. Partner feed: an insurer key pulls the district feed as CSV; show it has no names or coordinates; the export log entry.
6. `/research`: every number links to its code; measured cost per scan.

## Team items (unchanged; only people can do them)

Phone test (camera, microphone, QR), venue Wi-Fi run, open the deck in PowerPoint, 5 farmer and
5 dealer interviews for prices, rehearsal ×3, BGS arsenic download.
