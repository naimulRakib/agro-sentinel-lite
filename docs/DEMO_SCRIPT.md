# Demo Day script

Slot: 8 min demo, 5 min business, 5 min questions.

## Before going on stage
- After pulling the final code, run `npm run ready` on the demo laptop (checks `.env`, sets up the database, builds). The database has new columns and the seed adds `admin1@gmail.com`. The full list of what only the team can finish is in [TEAM_TASKS.md](TEAM_TASKS.md).
- Run `npm run preflight -- http://<laptop Wi-Fi address>:3000` on the demo laptop, with the app running. It signs in as every demo account, checks weather, map tiles and the photo model, makes one test scan with its PDF and deletes it. Fix every FAIL; read every WARN. Run it again at the venue.
- `npm run demo` (sets up the database, builds, starts; first run takes a few minutes). Needs `.env` from `.env.example` with `AUTH_SECRET` set; `GEMINI_API_KEY` is optional, without it scans still work and the assistant uses keyword answers.
- The build needs free disk space; keep a few GB free.
- The plot plan items depend on the plot. Open the dashboard beforehand and know which items your demo plot shows.
- Open the app at the laptop's Wi-Fi address, not `localhost`, so the phone can follow the QR code.
- Browsers block the microphone on a plain `http` Wi-Fi address. Type the question there, or, for voice, use a third window on `http://localhost:3000` and try it before going on stage.
- Two browser windows logged in: farmer and dealer. One earlier scan already open as a backup.
- Judges who want to try it themselves: point them to `/try`.
- No internet: use `/demo`. It needs none except the map background.
- On `/scan` itself, above the upload form: three switchable sample results (disease, chemical burn, not sure), each with a heavy-metal status. Good for a quick second pass through all three verdicts without a fresh upload, or as a backup for this step if a live photo is slow.
- `/demo` has no login or plot requirement, so officer and field accounts (who have no plot of their own) can reach it too. Each of its three scenarios now has a "try it like an officer would" button row: pick a finding, then see what the app said, same move as `/officer`, but practice only — nothing is saved or counted.
- Backups: two captioned walkthrough videos, no sound, meant to be read aloud like a script — [video/AgroSentinel-pitch-3min.mp4](video/AgroSentinel-pitch-3min.mp4) (3 min) and [video/AgroSentinel-pitch-5min.mp4](video/AgroSentinel-pitch-5min.mp4) (5 min) — and the PDF of the deck. Put all three on a phone and a USB stick. The run sheet, pitch script and answers are in [PITCH_SCRIPT.md](PITCH_SCRIPT.md).

## The morning of the demo: check the live scan
Smoke exposure comes from the real wind of the past 7 days, so the live result changes from week to week. Before going on, scan the sample burnt-leaf photo on the **Narayanganj** plot (the most exposed demo plot; it said "chemical injury, do not spray" on Dec 16 and again on Dec 18). On the Savar plot the same photo said "not sure" that day, because the smoke index was 0.33, under the 0.35 block level. If Narayanganj is also "not sure" that morning, say so on stage: the app is reading this week's wind, and the scripted case on `/demo` shows the blocked-spray result.

A first-time photo waits for the model: on Dec 18 it took 12.5 s on average and up to 27 s (`data/cost.json`). Keep talking while it works; after 50 s the scan answers "not sure" rather than hang. A photo that has been scanned before is not sent to Gemini again: "How this result was made" then says the analysis was reused. That keeps the scan working if the venue internet is slow. To show a real model call on stage, scan a different photo there from the one you checked with.

## Demo (8 min)
| Time | Screen | Say |
|---|---|---|
| 0:00 | Home | Smoke damage looks like disease, so farmers spray and it cannot help. |
| 0:30 | `/demo`, kiln case | Verdict, "do not spray", the Why panel, then the second opinion: a separate check by odds that never changes the verdict. |
| 1:45 | Wind map, press Play | A published plume model: wind, sunshine and cloud decide whether kiln smoke reached the field. Not the AI. |
| 2:30 | `/scan`, Narayanganj plot, live photo | Real scan. Point at "How this result was made". If it says "not sure", that is deliberate. Then tap **বাংলা**: the whole result, with the reasons, is in the farmer's language. |
| 3:30 | Dashboard | The risk indicator and what it could not check; the map with this hour's wind over the mapped kilns (tap Satellite). Money at stake (example figures on the demo plots, say so), spray weather, the plan with its sources. Ask the assistant in Bangla about brick-kiln smoke; then ask for a dose and show it refusing. |
| 4:45 | `officer1@gmail.com` | The officer labels a shared scan **before** seeing the app's answer. That is how we will measure it. |
| 5:30 | Dealer window, then `/data` | Clusters (synthetic data, say so). Pull the insurer feed; show plot codes, no names or places, and the log entry. Point at the insurer example: "an example, not an insurance policy", and crop loss sent as empty with the reason. |
| 6:45 | `/evaluate`, `/research` | Measured: 6 of 70. Then the evidence table: photo alone 5 of 18, everything 11 of 18, on scenarios we wrote (say "synthetic" first). On `/research`, set the metal calculator (lab over the limit, high-arsenic district) and show it is the same code a scan runs. |
| 7:30 | Complaint letter, then evidence report | On the pollution result, open the Bangla letter to the Department of Environment: the farmer signs and submits it, the app sends nothing. Then download the report and scan its QR with a phone. |

Before the demo: share one Gazipur scan (tick "Share this result") so the officer has something to label, and issue one insurer key on `/data`.

## If there is time, or a judge asks
- **Draw a plot:** Add plot → tap the map to zoom in → "Draw the boundary" → the area is measured.
- **Neighbours:** tick "Warn neighbouring plots" when logging a spray, or report polluted water; a second farmer account within range sees it without a name.
- **Field reports:** `field1@gmail.com` files one with location and photo; `officer1@gmail.com` approves it on `/field`; only then do nearby farmers see it.
- **Field report with a reading:** as `field1@gmail.com`, choose Soil, type a pH, tap "Place on the map" and tap the field; the officer sees the reading and "placed on the map".
- **Staff accounts:** as `admin1@gmail.com`, `/admin/team`: add a field worker, then switch them off; their next click signs them out.
- **Field workers label blind too:** `field1@gmail.com` → "Label shared scans blind". Their labels are scored on `/evaluate` but never count as an officer's confirmation.
- **For partners' AI tools:** `/api/mcp` with the insurer key from `/data` (read-only, same licence and anonymisation).

## Questions to expect
- **Is the risk number accurate?** It is not a measurement. It adds up what we know with weights we chose, shows each part, and says what it could not check.
- **Is the complaint letter AI-written?** No. It is fixed Bangla text filled from the scan record. It says the screening is not a laboratory result and that being upwind does not prove a site caused the damage.
- **How accurate is it?** "Naming the disease from a photo is not reliable yet: 6 of 70 on field photos, 20 of 39 on close-ups. So the app does not name diseases at all. The spray block comes from wind, water and survey evidence, not from the disease name." Smoke and metal scoring are unmeasured.
- **Is this a ChatGPT wrapper?** The model reports what it sees; scoring, wind exposure and safety rules are our code, with tests. The assistant can only read this plot through our tools, and code checks its answers. We also trained our own classifier, measured it, and left it out because it was not good enough.
- **Where does the advice come from?** A small library of summaries we wrote from published studies and official pages, one entry being our own unvalidated rule of thumb. The assistant searches it and names the source. It is a prototype library, not expert-reviewed.
- **Can it detect heavy metals?** No. A photo cannot show them. The app flags where testing is worth it, from water source and mapped industry, and tells the farmer what to test. If the farmer has a laboratory result for their irrigation water, they enter it on the plot page and the app compares it with FAO's limits (try arsenic 0.2 mg/L to show the effect).
- **What is the second opinion?** "Each visible clue multiplies the odds of disease, smoke or metal. We set those odds by hand from what is known, so it is shown beside the verdict and does not change it until officers' blind labels show it can be trusted."
- **Why did the same photo give a different answer on another plot?** The wind and nearby sources differ. That is the point: the photo alone cannot tell.
- **Are those factories real?** They are sites mapped in OpenStreetMap. The scripted demo cases use an illustrative kiln. We do not know which sites are operating or what they emit.
- **Who pays?** Dealers, insurers and NGOs; farmers use it free. Give prices only if we asked buyers.
- **Is 11 of 18 your accuracy?** No. Those are 18 scenarios we wrote, with the answer chosen by us, run once. They show what each kind of evidence changes in the rules. Field accuracy needs officers' blind labels, which the app collects.
- **Why does a scan take 10 to 20 seconds?** That is the photo model's answer time, measured: 12.5 s on average on Dec 18. The result page shows how long each step took. If the model is down, backups are tried, all within 50 s.
- **What if it is wrong?** It never names a chemical, it sends the farmer to an officer, and it records the officer's finding. Officers label scans blind, and `/evaluate` counts how often the app agrees.
