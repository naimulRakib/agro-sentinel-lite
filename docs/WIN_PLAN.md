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
