# Lean canvas and SDG metrics (working draft)

No market figure is filled in until it has a source. **TODO** marks what the team must research.

## Lean canvas

| Block | Content |
|---|---|
| Problem | Damage from industrial pollution can look like disease, so farmers spray when spraying cannot help. |
| Customers | Rice farmers near industrial belts (users). Agro-input dealers, insurers, exporters, NGOs and DAE (payers). |
| Value | Says why the crop is sick and whether to spray, and says "not sure" when evidence conflicts. |
| Solution | Leaf photo + 7-day wind exposure + water and soil history, combined by auditable rules. |
| Channels | Union agriculture offices, input dealers, farmer groups. |
| Revenue | Free for farmers. Dealer dashboard subscription, per-report fee for insurers and exporters, NGO/DAE licences. The partner feed (`/data`, API keys per buyer type, every pull logged) is built; prices are not set. |
| Costs | Vision API calls, hosting, SMS/voice, field verification. |
| Key metrics | See below. |
| Edge | Verified local scan history linked to pollution sources (builds up with use; we do not have it yet). |

## Numbers

Sourced national figures and the pitch are in [PITCH.md](PITCH.md). Added today:

- Rural farm households: 1.59 crore in the 2019 BBS Agriculture Census, up from 1.43 crore in 2008 ([Daily Star](https://www.thedailystar.net/node/1819603)). Farm households were 53.82% of all households in 2019 ([Dhaka Tribune](https://www.dhakatribune.com/amp/business/191597/one-fourth-of-country-s-farmer-families-landless)). These two figures measure different things; do not divide one by the other.
- Vision cost per scan, **latest measurement** (2026-12-18, `npm run cost`, saved in `data/cost.json` so it shows on `/evaluate` on any machine): 10 calls on Dhan-Shomadhan field photos averaged 1,809 tokens in and 165 out, $0.0010 (about BDT 0.11). The model answered in 12.5 s on average (5 to 27 s, one timed-out attempt retried), about three times slower than on Dec 16; plan the live demo around a 10 to 20 s wait.
- Vision cost per scan, earlier measurement (2026-12-16, after the second-opinion questions were added to the prompt): 10 real calls (8 field photos, 2 sample images) averaged 1,997 tokens in and 154 out, $0.0010 (about BDT 0.12), 4.3 s including retries.
- Vision cost per scan, earlier measurement: every scan now stores the token counts the API returns. Two real scans averaged 1,676 tokens in and 86 out, 2.1 s, which is $0.0007 (about BDT 0.09) at list price, well under the estimate below. Two scans is a tiny sample; the `/evaluate` page keeps the running average. Photo analysis only, not hosting or SMS. Earlier estimate: the Gemini API price page lists Flash-Lite at $0.30 per 1M input tokens and $2.50 per 1M output tokens ([ai.google.dev](https://ai.google.dev/gemini-api/docs/pricing)). One scan sends one photo plus a prompt and gets back a short JSON. Assuming at most 2,000 input and 500 output tokens, that is about $0.002 (under BDT 0.3). **This is an estimate from list prices. We have not measured real token use**, and search results disagreed on the exact Flash-Lite rate, so confirm on the page before quoting it.

Still to find:

- Agricultural holdings in Dhaka, Gazipur and Narayanganj (BBS Agriculture Census 2019 district reports; not found in search).
- Pesticide spend per season per farm (farmer interviews or a readable BRRI / DAE source).
- Price a dealer would pay per month (ask at least 5 dealers).

## SDG targets and what the product will count

| Target | In-app metric |
|---|---|
| 2.4 Sustainable agriculture | Scans where spraying was advised against |
| 3.9 Harm from hazardous chemicals and pollution | Estimated pesticide not applied (method to be stated next to the number) |
| 12.4 Chemicals management | Pollution evidence reports generated and verified |
