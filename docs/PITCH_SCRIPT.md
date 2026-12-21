# Demo Day: run sheet, 5-minute pitch script and answers

For the team on stage on 21 December. The slot is 2 min to set up, 8 min live demo, 5 min business pitch, 5 min questions. The rubric: working product 35%, business model, scalability and practicality 30%, AI beyond a prompt wrapper 15%, real problem and SDG impact 10%, presentation 10%.

What you need:
- Slides: [AgroSentinel-pitch.pptx](AgroSentinel-pitch.pptx). Slides 1 to 13 are the talk; the appendix holds backups. The speaker notes carry the same script as below. The PDF copy, [AgroSentinel-pitch.pdf](AgroSentinel-pitch.pdf), is for a venue computer without PowerPoint or Keynote.
- Demo steps with timings: [DEMO_SCRIPT.md](DEMO_SCRIPT.md).
- Backup videos, captioned, no sound, the captions written as a script to read aloud (not transcript-style labels) so a presenter can narrate straight off the screen if the room can't hear them, or a judge can read them unaided: [video/AgroSentinel-pitch-3min.mp4](video/AgroSentinel-pitch-3min.mp4) (3 min) and [video/AgroSentinel-pitch-5min.mp4](video/AgroSentinel-pitch-5min.mp4) (5 min). Recorded on 21 Dec from the running app. Re-record with `node scripts/record-pitch-video.mjs <address> --share --cut=3min` (or `--cut=5min`) against a demo copy.

## Roles
At least two registered members must be there in person. Decide the names before the day.

| Role | Does |
|---|---|
| **Driver** | Runs the laptop during the demo and talks through it. Keeps the browser tabs in order. |
| **Pitcher** | Gives the 5-minute pitch from the slides. |
| **Answerer** | Takes the technical questions (accuracy, AI, data). The pitcher takes business questions. |

With two people, the driver also answers the technical questions.

## The 20 minutes
| Clock | What | Who |
|---|---|---|
| 0:00–2:00 | Connect the laptop. Slide 1 on the projector. In the browser, open tabs in order: home, `/demo`, `/scan` (farmer), dashboard, officer window, dealer window, `/data`, `/evaluate`, `/research`, one earlier scan as a backup. | Driver |
| 2:00–2:10 | Slide 1: "We are Team Green Hydra. AgroSentinel tells a rice farmer whether a damaged leaf is disease, smoke or heavy metal, and when spraying will not help. Let us show you the working app." | Pitcher |
| 2:10–10:00 | Slide 2 stays up while switching to the browser. Live demo as in [DEMO_SCRIPT.md](DEMO_SCRIPT.md). Watch the time: at 9:30, jump to the complaint letter and close the demo. | Driver |
| 10:00–15:00 | Slides 3 to 13: the script below. | Pitcher |
| 15:00–20:00 | Questions. Answers below. | Both |

## Pitch script (5 minutes, about 650 words)
Speak slowly. Every number here has a source on the slide; never add one that is not on the slides.

**Slide 3, problem (0:00–0:35).** "A rice farmer near a brick kiln sees burnt, yellow leaf tips. It looks like disease, so they buy a fungicide and spray. But if the damage came from kiln smoke or dirty canal water, that spray cannot help: the farmer loses money, adds chemicals to the field, and nobody records the pollution. An IFPRI study of more than nine thousand kilns found vegetation health falling near them, year after year."

**Slide 4, who it is for (0:35–1:05).** "Bangladesh has 16.9 million farm holdings, and 92 percent are under about one hectare. Fourteen million grow Aman rice. We start where smoke meets rice: plots near kilns and factories in Savar, Gazipur and Narayanganj. We have not counted those holdings yet, so we will not give you a made-up market size."

**Slide 5, what we built (1:05–1:40).** "AgroSentinel answers three questions from one scan. Why is the leaf damaged: disease, smoke or chemical, or heavy metal, with every reason shown. Should I spray: when the pollution evidence is strong, it says no. And how sure is it: when the evidence conflicts, it says not sure and sends the farmer to an officer. Photo apps like Plantix already name diseases; in our search we found none that checks wind exposure from pollution sources."

**Slide 6, beyond a wrapper (1:40–2:10).** "This is not a prompt wrapper. Gemini only reports what it sees in the photo. Our own code adds seven days of real wind run through a published plume model, kilns and factories mapped in OpenStreetMap, water tests and the farmer's survey. A rules engine with 217 automated tests makes the decision and can block the spray. Officers label scans blind, and those labels measure us; they never feed back as evidence."

**Slide 7, the evidence test (2:10–2:40).** "Does the extra evidence matter? We took it away. On 18 scenarios we wrote ourselves, synthetic and not field accuracy, the photo alone got 5 right. With wind, sources, water and survey: 11, and not one smoke or metal case was called disease. Most of the rest it answered not sure, which is what we want when evidence is missing."

**Slide 8, who pays (2:40–3:20).** "Farmers use it free; that is how we get scans. The organisations that need what those scans reveal pay. Input dealers get an area dashboard of what is damaging crops nearby, as a monthly subscription. NGOs, DAE and the Department of Environment get district views from shared, anonymised scans, under licence. Insurers and exporters pay per report for per-plot risk and screening flags. The partner feed is already built, with keys, logging and no names. Prices we set only after talking to buyers."

**Slide 9, cost and scale (3:20–3:50).** "It is cheap to run. We measured the AI cost on real calls: about a tenth of a US cent per scan, 11 paisa. A million scans a month is about 955 dollars of model cost. Hosting and support come on top, and we have not measured them, so we claim no margin. Weather and map data cover the whole country, and a new area is a new map box in our import script."

**Slide 10, go to market (3:50–4:20).** "We go to market through people farmers already trust. First, a pilot in one union with the Upazila agriculture office: free for farmers, and officers label scans blind, so we finally measure field accuracy. Then dealers in that area, where we test what they will pay. Then district feeds for NGOs and government, and insurer pilots."

**Slide 11, impact (4:20–4:40).** "Every scan where we advise against spraying is a spray that did not have to happen: that is SDG 2.4 and 3.9. Every complaint letter and verifiable report is evidence for chemicals management, SDG 12.4. The app counts all three per district, without names."

**Slide 12, proven and not yet (4:40–4:55).** "We tell you what is proven. Naming diseases from a photo is not reliable yet, 6 of 70 for Gemini, so the app names none. Smoke and metal accuracy in the field is not measured yet; the officer labels will measure it."

**Slide 13, close (4:55–5:00).** "Before you spray, know why the leaf is damaged. We are looking for one union to pilot with, and introductions to dealers, NGOs and insurers. Thank you."

The cost figures on slide 9 come from `data/cost.json`; if the deck is rebuilt after a new cost run, read the new numbers off the slide.

## Never say
- A percentage of farmers who confuse pollution with disease. Nobody has measured it.
- That the kiln study measured rice yield. It measured vegetation health.
- "Nobody else does this." Say "we have not found one".
- That 11 of 18 is accuracy. It is 18 scenarios we wrote.
- A price, a customer or an interview that did not happen.
- That the app detects heavy metals. It flags where testing is worth it.

## Questions and answers
Answer in one or two sentences, then stop. If you do not know, say so and say how you would find out.

**How accurate is it?** "Naming the disease from a photo is not reliable yet: Gemini got 6 of 70 field photos, our own model 27 of 84. So the app names no disease. The spray block comes from wind, water and survey evidence. Smoke and metal accuracy in the field is not measured; officers' blind labels will measure it."

**Is this a ChatGPT wrapper?** "No. The model only reports what it sees. Scoring, wind exposure and the safety rules are our code, with 217 tests. Take the evidence away and right answers drop from 11 to 5 of 18 scenarios. The assistant reads the plot only through our tools, and code checks its answers."

**Plantix already does this.** "Plantix names diseases from a photo. We answer a different question: is it disease at all, or smoke or metal, and should you spray."

**How do you make money, and when?** "Farmers are free. Dealers subscribe to the area view, NGOs and government license district data, insurers pay per report. The feed is built; prices come after the pilot, when we have talked to buyers."

**Why would a dealer pay to hear "do not spray"?** "A real tension. The offer is trust and knowing what the area needs, and we have to test it. NGOs, government and insurers do not have that conflict, so they are the stronger buyers."

**What does it cost to run?** "About a tenth of a US cent per scan for the AI, measured on real calls. Hosting and support we have not measured, so we claim no margin."

**How does it scale?** "Weather comes from Open-Meteo for any point in the country; kiln and factory sites come from OpenStreetMap through our import script. Photos are shrunk on the phone and scans queue when offline."

**Is your data fake?** "The area dashboard data is synthetic and labelled so on screen. Site positions are real OpenStreetMap entries; we do not know which are running or what they emit. The live scan you saw used this week's real wind."

**Can it detect heavy metals?** "No; a photo cannot show them. It flags where a soil or water test is worth it, from water source and nearby industry. With a lab result for the irrigation water, it compares it with FAO limits."

**What if it is wrong?** "It never names a chemical, it says not sure when evidence conflicts, and it sends the farmer to an officer. Officers label scans blind, and the accuracy page counts how often we agree."

**Why does a scan take 10 to 20 seconds?** "That is the photo model's answer time: 12.5 seconds on average. After 50 seconds the scan answers not sure rather than hang."

**Privacy?** "Scans are shared only if the farmer ticks the box. Partner feeds carry no names, phone numbers, photos or places, plots appear as codes, and every pull is logged. A farmer can export or delete everything."

**Why trust an AI with farmers' money?** "We do not ask anyone to. It is decision support, not a laboratory test, and every result says how to confirm it."

**What did you build in the build phase?** "Everything you saw: the engine, the scan, the dashboard, the officer and partner views, the evaluation. The repository history shows when each part was written."

## If something fails
| Problem | Do this |
|---|---|
| Venue internet down | Open `/demo`: the scripted cases need no internet except the map background. Say so. |
| The live scan is slow | Keep talking; it answers within 50 s. If it says "not sure", explain that this is deliberate. |
| The live scan says "not sure" on Narayanganj | "The app reads this week's real wind; this week it was not enough to block the spray." Then show the blocked case on `/demo`. |
| The laptop fails | Play the backup video from a phone or a second laptop, and talk over it. |
| Projector cannot show the app | Appendix slides 15 to 19 show the main screens. |
| No PowerPoint or Keynote on the venue computer | Use the PDF copy of the deck. |

## The morning of 21 December
1. On the demo laptop: `git pull`, `npm run ready`, start the app, then `npm run preflight -- http://<Wi-Fi address>:3000`. Fix every FAIL.
2. Scan the sample burnt leaf on the Narayanganj plot and note the result (see [DEMO_SCRIPT.md](DEMO_SCRIPT.md)).
3. At the 09:00 briefing, ask whether you may present from your own laptop and whether there is Wi-Fi for it.
4. Copy the video and the PDF deck onto a phone and a USB stick.
5. Rehearse the pitch twice with a timer. It must finish by 5:00.
6. Code freeze is 2:00 PM: no pushes after that.
