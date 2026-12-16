# Demo Day script

Slot: 8 min demo, 5 min business, 5 min questions.

## Before going on stage
- `npm run demo` (sets up the database, builds, starts; first run takes a few minutes). Needs `.env` from `.env.example` with `AUTH_SECRET` set; `GEMINI_API_KEY` is optional, without it scans still work and the assistant uses keyword answers.
- The build needs free disk space; keep a few GB free.
- The plot plan items depend on the plot. Open the dashboard beforehand and know which items your demo plot shows.
- Open the app at the laptop's Wi-Fi address, not `localhost`, so the phone can follow the QR code.
- Browsers block the microphone on a plain `http` Wi-Fi address. Type the question there, or, for voice, use a third window on `http://localhost:3000` and try it before going on stage.
- Two browser windows logged in: farmer and dealer. One earlier scan already open as a backup.
- Judges who want to try it themselves: point them to `/try`.
- No internet: use `/demo`. It needs none except the map background.

## Demo (8 min)
| Time | Screen | Say |
|---|---|---|
| 0:00 | Home | Smoke damage looks like disease, so farmers spray and it cannot help. |
| 0:45 | `/demo`, kiln case | Verdict, "do not spray", then the Why panel line by line. |
| 2:00 | Wind map, press Play | The wind, not the AI, shows whether the kiln reached the field. |
| 3:00 | `/scan`, live photo | Real scan. If it answers "not sure", explain that this is deliberate. |
| 4:00 | Dashboard, "Plan for this plot" | What to test or watch here, each item with the study behind it. Open one source link. |
| 4:30 | Dashboard | Spray weather. Ask the assistant in Bangla whether brick-kiln smoke harms rice and show it naming the source. Then ask for a medicine dose and show it refusing. |
| 5:30 | Evidence report | Download, scan the QR with a phone. |
| 6:30 | Dealer window | Clusters from shared results. Say the data shown is synthetic. |
| 7:30 | `/evaluate` | The measured number, and what is not measured. |

## Questions to expect
- **How accurate is it?** "Naming the disease from a photo is not reliable yet: 6 of 70 on field photos, 20 of 39 on close-ups. So the app does not name diseases at all. The spray block comes from wind, water and survey evidence, not from the disease name." Smoke and metal scoring are unmeasured.
- **Is this a ChatGPT wrapper?** The model reports what it sees; scoring, wind exposure and safety rules are our code, with tests. The assistant can only read this plot through our tools, and code checks its answers. We also trained our own classifier, measured it, and left it out because it was not good enough.
- **Where does the advice come from?** A small library of summaries we wrote from published studies and official pages, one entry being our own unvalidated rule of thumb. The assistant searches it and names the source. It is a prototype library, not expert-reviewed.
- **Can it detect heavy metals?** No. A photo cannot show them. The app flags where testing is worth it, from water source and mapped industry, and tells the farmer what to test. If the farmer has a laboratory result for their irrigation water, they enter it on the plot page and the app compares it with FAO's limits (try arsenic 0.2 mg/L to show the effect).
- **Are those factories real?** They are sites mapped in OpenStreetMap. The scripted demo cases use an illustrative kiln. We do not know which sites are operating or what they emit.
- **Who pays?** Dealers, insurers and NGOs; farmers use it free. Give prices only if we asked buyers.
- **What if it is wrong?** It never names a chemical, it sends the farmer to an officer, and it records the officer's finding. Show it: sign in as `officer1@gmail.com` (Gazipur), open a shared scan, confirm it, then show `/evaluate` counting it and the measured cost per scan.
