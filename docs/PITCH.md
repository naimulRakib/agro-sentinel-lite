# Business pitch (5 minutes)

Slides for this pitch: `AgroSentinel-pitch.pptx` (13 slides for the opening, the demo map and the 5-minute pitch, then an appendix of app screens as a backup for the live demo; speaker notes carry the script). The word-for-word script with timings, the Demo Day run sheet and the answers to likely questions are in [PITCH_SCRIPT.md](PITCH_SCRIPT.md); this page keeps the sources and the reasoning behind each number. Rebuild with `docs/deck/build.js`; the evidence and cost slides read their numbers from `data/ablation.json` and `data/cost.json`. Every number below has a source. Anything unproven is called a plan or an assumption; say it that way on stage.

## 1. Problem (0:00 – 1:00)
- Damage from smoke or contaminated water can look like disease. A farmer who reads it as disease buys a spray that cannot help.
- Brick kilns harm nearby vegetation: an IFPRI study of 9,187 kilns and satellite data for 2002–2024 found a persistent decline, roughly 1 percent a year in local vegetation productivity per marginal increase in kiln presence [1]. This is vegetation health, **not** a measured rice yield loss.
- We have **not** measured how often farmers confuse pollution damage with disease. Do not quote a percentage.

## 2. Who it is for (1:00 – 1:45)
- Bangladesh has 16.9 million agricultural holdings; 15.5 million (about 92%) are between 0.02 and 1.01 hectares [2].
- 14.1 million holdings grow Aman rice and 13.5 million grow Boro [2].
- Start: rice farmers near industry in Savar, Gazipur and Narayanganj. We have not counted the holdings in that belt, so give no local market size yet.

## 3. What exists, and what is different (1:45 – 2:30)
- Crop diagnosis apps already work in Bangladesh, including Plantix, the government-linked Krishoker Janala and others [3]. Say so before a judge does.
- In a short web search we found none that says it checks wind exposure from pollution sources. Say "we have not found one", not "nobody does this".
- Our difference: why the crop is damaged (disease, smoke or metal), when not to spray, "not sure" when evidence conflicts, and a record that can be checked.
- Planning, not only diagnosis: each plot gets a list of what to test or watch, with the research it rests on.

## 4. Who pays (2:30 – 4:00)
Farmers use it free. All of these are **untested assumptions** until we have spoken to buyers.

| Buyer | What they get | How they pay |
|---|---|---|
| Agro-input dealers | Area dashboard: what is damaging crops nearby | Monthly subscription |
| NGOs and DAE | District view from shared, anonymised scans | Licence |
| Insurers, exporters | Per-plot risk with an example trigger (marked "not an insurance policy"); screening flags | Per report |

Cost per scan is mainly the photo-model call: **measured** at about USD 0.0010 (BDT 0.11) on 10 calls on 18 Dec (`npm run cost`, `data/cost.json`). Hosting, support and field checks are not measured, so state no margin.
Break-even per area = (hosting + support) ÷ (dealer price − that dealer's scan costs). Fill in only with measured cost and a price dealers accepted.

## 5. Impact and next steps (4:00 – 5:00)
- SDG 2.4, 3.9, 12.4. Counted in the app: scans where spraying was advised against, evidence reports, officer findings.
- Next: field test with one union; blind comparison against an agriculture officer; soil and water tests for the metal score; surveyed list of real pollution sources.

## Hard questions
- **"How accurate is it?"** Disease naming: Gemini got 6 of 70 field photos [4] and 20 of 39 close-ups; our own trained model got 27 of 84 field photos (different photo sets, so do not compare them directly). Neither is good enough, so the app names no disease. Pollution side: not measured.
- **"Is the AI just a wrapper?"** Take the evidence away and see: on 18 scenarios we wrote, the photo alone got 5 right, everything together 11, with no smoke or metal case called disease. Say these are synthetic, not field accuracy.
- **"Plantix already does this."** It diagnoses from a photo. We add the pollution side and tell the farmer when spraying will not help.
- **"Your data is fake."** The area dashboard data is labelled synthetic. Source positions come from OpenStreetMap; their emission weights are our estimates. Real use needs field data.
- **"Why would a dealer pay to tell farmers not to spray?"** A real tension. The offer is trust and knowing what the area needs; we have to test it. NGO, DAE and insurer buyers do not have this conflict.

## Before the day: 10 short interviews
Write down real answers; quote only what was said.

**5 farmers** — গত মৌসুমে ফসলের কী ক্ষতি হয়েছিল? · কী ভেবে ওষুধ কিনেছিলেন, কত টাকা লেগেছিল? · কাছে কারখানা বা ইটভাটা আছে? · ক্ষতি হলে কার কাছে যান? · ছবি তুলে জানতে পারলে ব্যবহার করবেন?

**5 input dealers** — মাসে কতজন কৃষক ফসলের সমস্যা নিয়ে আসেন? · এলাকার রোগের খবর আগে জানলে কী লাভ? · মাসে কত টাকা দিতেন, নাকি দিতেন না? · "স্প্রে করবেন না" বলে এমন অ্যাপ রাখবেন?

## Sources
1. Mahzab, Bakhtiar, Mattsson, Anowar (2025), *Effects of brick kiln industry on agricultural productivity: A natural experiment in Bangladesh*, IFPRI. https://ideas.repec.org/p/fpr/ifprid/180697.html (abstract read)
2. FAO, *Bangladesh – Agricultural Census 2019 – Main results*. https://www.fao.org/fileadmin/templates/ess/ess_test_folder/World_Census_Agriculture/WCA_2020/WCA2020_TMRs/TMR_Bangladesh_2019_12052023.pdf
3. Plantix pilot: https://agrilinks.org/post/agriculture-and-climate-change-call-plantix-your-crop-doctor-help · Others from search results, not tested by us.
4. Our tests: Dhan-Shomadhan (Hossain et al., CC BY 4.0), 70 scored field photos, `data/evaluation.json`; UCI Rice Leaf Diseases, doi:10.24432/C5R013 (CC BY 4.0), 39 scored close-ups, `data/evaluation-uci.json`.
