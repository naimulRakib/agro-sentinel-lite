# Demo Day script

Slot: 8 min demo, 5 min business, 5 min questions.

## Before going on stage
- `npm run db:setup && npm run build && npm start`
- Open the app at the laptop's Wi-Fi address, not `localhost`, so the phone can follow the QR code.
- Two browser windows logged in: farmer and dealer. One earlier scan already open as a backup.
- No internet: use `/demo`. It needs none except the map background.

## Demo (8 min)
| Time | Screen | Say |
|---|---|---|
| 0:00 | Home | Smoke damage looks like disease, so farmers spray and it cannot help. |
| 0:45 | `/demo`, kiln case | Verdict, "do not spray", then the Why panel line by line. |
| 2:00 | Wind map, press Play | The wind, not the AI, shows whether the kiln reached the field. |
| 3:00 | `/scan`, live photo | Real scan. If it answers "not sure", explain that this is deliberate. |
| 4:30 | Dashboard | Spray weather; ask the assistant in Bangla, then ask it for a medicine dose and show it refusing. |
| 5:30 | Evidence report | Download, scan the QR with a phone. |
| 6:30 | Dealer window | Clusters from shared results. Say the data shown is synthetic. |
| 7:30 | `/evaluate` | The measured number, and what is not measured. |

## Questions to expect
- **How accurate is it?** "Naming the disease from a photo is not reliable yet: 6 of 70 on field photos, 20 of 39 on close-ups. So the app does not name diseases at all. The spray block comes from wind, water and survey evidence, not from the disease name." Smoke and metal scoring are unmeasured.
- **Is this a ChatGPT wrapper?** The model reports what it sees; scoring, wind exposure and safety rules are our code, with tests. The assistant can only read this plot through our tools, and code checks its answers. We also trained our own classifier, measured it, and left it out because it was not good enough.
- **Are those factories real?** They are sites mapped in OpenStreetMap. The scripted demo cases use an illustrative kiln. We do not know which sites are operating or what they emit.
- **Who pays?** Dealers, insurers and NGOs; farmers use it free. Give prices only if we asked buyers.
- **What if it is wrong?** It never names a chemical, it sends the farmer to an officer, and it records the officer's finding.
