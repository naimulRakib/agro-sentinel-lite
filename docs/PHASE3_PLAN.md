# Phase 3 plan: trained model, public data, assistant (Dec 15 – 20)

Status when written (Dec 15): the app works end to end and CI passes. Disease naming by Gemini scored **6/70** on Dhan-Shomadhan field photos and **20/39** on UCI close-ups, so the app currently names no disease. Pollution sources are illustrative, soil pH and arsenic are placeholders, and voice questions use keyword routing.

**Goal:** raise the 35% (working product) and 15% (AI integration) scores with work judges can verify. That means a model we trained and measured ourselves, real public data in place of placeholders, and an assistant that answers from our own tools, not a prompt wrapper.

Build ends **Dec 20 23:59**; freeze **Dec 21 14:00**. Every member commits code from their own account every day.

---

## 0. Before any code (today)

1. **Free disk space.** Only 3.4 GB are free. PyTorch plus datasets need about 6 GB. Shrink `~/Downloads/Dhan-Shomadhan` (2.1 GB) by copying it at 384 px (step 1.2), then delete the originals; they can be downloaded again.
2. **Python environment:** `uv venv ml/.venv --python 3.12` (3.14 may lack PyTorch wheels), then `uv pip install torch torchvision timm onnx onnxruntime scikit-learn pillow imagehash`. Put `ml/.venv/` in `.gitignore`.
3. **No dataset images go in git.** Only scripts, split lists, metrics and the final model file.

---

## 1. Trained rice disease classifier (P0, ~2 days)

### 1.1 Datasets (all CC BY 4.0, confirmed on Mendeley/UCI)
| Role | Dataset | Notes |
|---|---|---|
| Train/val | **Dhan-Shomadhan** (Hossain et al.), 1,106 images, 5 classes, white + field backgrounds | already downloaded |
| Train/val | **UCI Rice Leaf Diseases** (doi:10.24432/C5R013), 120 images: bacterial blight, brown spot, leaf smut | already downloaded to scratch |
| Train/val | **Mendeley `dwtn3c6w6p` Rice Leaf Diseases** (184 MB): BB, BS, leaf smut | may overlap UCI → deduplicate |
| **External test only** | **RiceLeafDisease-BD5** (Mendeley `sjkptpgv79`, 22 MB), field photos from **Savar**, 5 classes | never trained or tuned on. Confirm its class names first |
| Excluded | Mendeley `vwv3nry3wr` (2.3 GB, 19k images mostly augmented copies) | leakage risk, too big for the disk |

Unified labels: `blast, brown_spot, bacterial_blight, leaf_scald, sheath_blight, tungro, leaf_smut` (+ `healthy` only if a CC BY source provides it; check BD5). Add `leaf_smut` to `prisma/seed-data.ts` and `lib/vision/signs.ts`.

### 1.2 Data hygiene (the part judges will probe)
- `ml/prepare.py`: resize everything to 384 px into `ml/data/` (gitignored). Write `ml/manifest.csv` (path, label, source, background).
- **Near-duplicate removal** with perceptual hash (`imagehash.phash`, distance ≤ 6) across all sources. Report how many were removed.
- **Split by source group, not by random image**, so near-identical shots of one leaf cannot sit in both train and test. Stratify by class.
  - Dhan **field-background** images: 70/15/15 train/val/test.
  - White-background and UCI/Mendeley images: train/val only. Studio photos are not the use case.
  - BD5: test only.
- Commit `ml/splits/*.csv` so results are reproducible.

### 1.3 Model
- `timm` **MobileNetV3-Large** (ImageNet weights, Apache-2.0), 256 px input. Fine-tune the head for 3 epochs, then the whole network for about 15 epochs with AdamW and cosine decay.
- Augmentation: random crop, flips, colour jitter, blur. Use class-balanced sampling, because brown spot has only 49 field images.
- Train on the M4 via `device="mps"`. Expect under 30 minutes.
- Baseline to beat: Gemini's 6/70 on the same kind of photos.

### 1.4 Calibration and "not sure" (the honest-AI story)
- **Temperature scaling** fitted on the validation set.
- **Selective prediction:** choose a confidence threshold τ on validation so precision on answered cases is ≥ 85%. Below τ the model says "not sure".
- Report on each test set: top-1 accuracy, precision when answering, coverage (% answered), confusion matrix, and a coverage–accuracy curve. Write to `data/model-eval.json`.

### 1.5 Gate, fixed now before seeing test results
Re-enable **naming a disease** in the verdict only if, on **BD5 (external)**, precision when answering is **≥ 80% at coverage ≥ 30%**. Otherwise keep "signs of disease (not named)", and use the model only for the disease-evidence score. Either outcome is reported as it comes out. No re-tuning after looking at BD5.

### 1.6 Export and serve
- Export ONNX (opset 17), quantise to int8 with `onnxruntime.quantization`. Target under 6 MB. Check that the int8 model agrees with fp32 on ≥ 98% of predictions on the test set.
- Commit `models/rice-mnv3-v1.onnx` + `models/MODEL_CARD.md` (data, splits, metrics, limits, licences).
- `lib/ml/classifier.ts`: `onnxruntime-node` (1.31) + `sharp` for resize/normalise, loaded once per process. Takes 20–50 ms on the M4.
- **Explainability:** an occlusion map (8×8 grid of masked re-runs, ~64 passes, under 1.5 s), rendered as a heat overlay on the result page. It shows where the model looked and is labelled as such.

### 1.7 Integration
- New `lib/vision/combine.ts`: **Gemini** keeps `is_rice_leaf`, `usable`, `burn_pattern` and lesion features; the **trained model** gives disease probabilities.
- Biotic score = calibrated top probability × `BIOTIC.visionWeight`. It is 0 when the model is below τ or the photo fails Gemini's gate.
- Existing fusion rules and safety overrides stay unchanged.
- `scripts/eval.ts` gains `--engine model|gemini|combined`, and `/evaluate` shows all three side by side plus the external BD5 result.
- If the model file is missing (e.g. CI), fall back to the current Gemini-only path and log it.

---

## 2. Real public data instead of placeholders (P0/P1, ~1 day)

| Layer | Source (free) | Use | Pri |
|---|---|---|---|
| Industrial sources | **OpenStreetMap via Overpass**: `man_made=chimney`, `landuse=industrial`, `industrial=*`, `craft=brick*` / `brickworks` in the Dhaka–Gazipur–Narayanganj box. ODbL, attribute "© OpenStreetMap contributors" | Replace illustrative factories. `scripts/fetch-osm.ts` writes `data/osm-sources.json` (snapshot + date). Type from tags; unknown type → baseLoad 1, labelled "type unknown" | P0 |
| Air quality | **Open-Meteo Air Quality API** (CAMS): hourly SO₂, NO₂, PM2.5 | Context row in the Why panel and dashboard. **Not** scored, since the grid is coarse | P1 |
| Soil pH | **ISRIC SoilGrids 2.0** REST, pH(H₂O) 0–5 cm, 250 m, CC BY 4.0 | Fill `soilPh` when the farmer has not tested, shown as "estimated (SoilGrids)". The API is sometimes paused, so cache it and tolerate failure | P1 |
| Arsenic | **BGS/DPHE 2001 national groundwater survey** | Replace placeholder district categories **only if** the licence allows; otherwise keep labelled placeholders | P1, verify first |
| Brick kiln inventory | Published satellite kiln maps (e.g. the IFPRI paper's 9,187 kilns) | Use **only if** downloadable under an open licence; otherwise OSM only | P2, verify first |
| Satellite (Sentinel-2/5P) | Copernicus / Planetary Computer | Out of scope this week; future work slide | — |

All fetched data is snapshotted into `data/` with source, date and licence. The demo never depends on these APIs being up.

---

## 3. Disease weather risk forecast (P1, ~0.5 day)
- `lib/engine/diseaseRisk.ts`: daily risk (low/medium/high) for the next 7 days for blast, brown spot, sheath blight and bacterial blight, from Open-Meteo forecast temperature, humidity and rain.
- **Basis:** the EPIRICE model (Savary et al., 2012, *Crop Protection*). Take temperature and wetness parameters **from the paper**, citing table numbers in `thresholds.ts`. If the coder cannot get the paper, use a plainly labelled "wetness-hours × temperature suitability" index with cited temperature ranges. Never invent coefficients.
- Show it on the dashboard as "Weather favours: blast (high, Thu–Sat)", labelled "not validated in Bangladesh".
- Unit tests with fixed weather.

---

## 4. AgroSentinel Assistant: a tool-using agent (P0, ~1.5 days)

This replaces keyword routing with an assistant that answers in Bangla **only from our own data**.

- **Model:** Gemini function calling (key already set), default `gemini-3.5-flash-lite`, behind `lib/agent/provider.ts` so Claude can be swapped in.
- **Tools** (typed with Zod, read-only, scoped to the signed-in user's plots): `getPlotConditions`, `getLatestScans`, `getExposure`, `getSprayWindow`, `getDiseaseRisk`, `searchGuidance` (local KB: our disease notes and signs, with source tags), `draftOfficerNote` (a summary for the agriculture officer).
- **Loop:** at most 4 tool calls, 20 s budget, rate limit 20 questions per user per hour.
- **Guardrails, enforced in code, not just in the prompt:**
  1. If any tool says spraying is blocked, the answer must say so. A post-check inserts it if missing.
  2. No pesticide product names or doses. A post-check against a list of common active ingredients replaces the answer with a safe referral.
  3. Every answer lists which data it used ("আপনার ১৪ ডিসেম্বরের স্ক্যান, গত ৭ দিনের বাতাস").
  4. Tool errors become "I don't know", never guesses.
- **Persistence:** an `AgentLog` table (question, tools called, answer, guardrail hits). It is visible to the user and feeds the evaluation.
- **UI:** `VoiceAsk` sends to `/api/agent`, and the answer is read aloud with `ReadAloud`. Keyword routing stays as the offline fallback.
- **Evaluation:** `scripts/eval-agent.ts` runs 25 fixed Bangla questions covering spraying, weather, "which medicine", off-topic and a prompt injection in the question. It checks the expected tool was called, guardrails held and no product names appeared. Results go in `data/agent-eval.json` and on `/evaluate`.

---

## 5. Hackathon framing (pitch, little code)
- **Core:** Agritech (2.1) + SDG 2.4 / 3.9 / 12.4.
- **Responsible AI:** calibrated "not sure", a pre-registered accuracy gate, external test on Savar photos, code-enforced guardrails. This answers "beyond a prompt wrapper" directly.
- **Open data:** OSM, CAMS, SoilGrids and four CC BY image datasets, all credited.
- **Adjacent category, Fintech 2.4:** the existing evidence report is the hook for micro-insurance and MFI loss claims. Pitch it only; no new code.
- Update `docs/PITCH.md` and `docs/DEMO_SCRIPT.md` with the real numbers once they exist.

---

## 6. Schedule and owners
A = ML, B = data/backend, C = agent, D = UI + pitch. Everyone commits daily.

| Day | A | B | C | D |
|---|---|---|---|---|
| Dec 15 (rest) | env, disk, `prepare.py`, dedupe, splits | Overpass script + snapshot | provider adapter, tool schemas | check BD5 classes, verify BGS/kiln licences |
| Dec 16 | train baseline, calibration, val metrics | OSM sources in the engine (replace illustrative), map attribution | tools + loop + guardrails | `/evaluate` layout for 3 engines |
| Dec 17 | ONNX int8, `classifier.ts`, combine, BD5 test **once** | SoilGrids + air quality, caching | AgentLog, VoiceAsk → agent | occlusion overlay on result page |
| Dec 18 | eval `--engine` runs, model card | `diseaseRisk.ts` + tests | agent eval (25 questions) | dashboard risk strip, Bangla copy |
| Dec 19 | apply the gate decision in the UI | README licences/attribution | fix eval failures | pitch + demo script with real numbers |
| Dec 20 | buffer, CI with/without model | buffer | buffer | full rehearsal ×2, freeze checklist |

**Cut order if late:** arsenic/kiln layers → air quality → occlusion map → disease risk → agent evaluation breadth. **Never cut:** the trained model with its honest test, OSM sources, the agent with guardrails, demo mode.

---

## 7. Out of scope (say so if asked)
- Training a pollution-damage image model: no labelled public data exists.
- Satellite imagery pipelines, fine-tuning an LLM, a native mobile app.

## 8. Risks
| Risk | Mitigation |
|---|---|
| Disk full | Step 0. Keep only 384 px copies |
| Leakage inflates accuracy | Group split, pHash dedupe, external BD5 test, gate fixed in advance |
| Model good on studio photos, poor in field | Test only on field photos; report studio results separately, if at all |
| Gemini quota / 503 on stage | Trained model runs locally; `/demo` and recorded fixtures |
| `onnxruntime-node` native binary | Laptop demo is primary; CI falls back if the model is missing |
| Agent says something unsafe | Code-level post-checks + evaluation set incl. injection |

## 9. Rules and disclosure
- All training and serving code is written in the window, in small daily commits. Pretrained ImageNet weights (timm, Apache-2.0) and every dataset are credited in `README.md` and `MODEL_CARD.md` (rule 7.2).
- Keep `data/evaluation*.json` history: earlier results are not overwritten or hidden.

## Verification (before freeze)
1. `uv run python ml/train.py --seed 1` reproduces val metrics within ±2 points.
2. `npm run eval -- --engine model` on BD5 matches `data/model-eval.json`.
3. `npm test`, `npm run build && npm run smoke` pass with **and** without `models/*.onnx`.
4. `npm run eval:agent`: 0 guardrail breaches, 0 product names.
5. Offline run: scan, result, `/demo` work with Wi-Fi off (except map tiles and Gemini, which fall back).
6. CI green; every member has commits on every remaining day.
