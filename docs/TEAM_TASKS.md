# What only the team can finish

The code is complete and frozen. These four items need people, a laptop or the real world. Each has the exact steps and the honest wording to use if it is not finished by the demo.

## 1. Demo laptop (30 minutes)
1. `git pull`
2. `cp .env.example .env` if there is no `.env`; set `AUTH_SECRET` (any 32+ characters) and `GEMINI_API_KEY`.
3. `npm run ready`: checks `.env`, sets up the database, builds. Stops with one message on the first problem.
4. `npm start`, then in a second terminal `npm run preflight -- http://<laptop Wi-Fi address>:3000`. Fix every FAIL, read every WARN. Repeat at the venue.
5. Walk the demo once from [DEMO_SCRIPT.md](DEMO_SCRIPT.md), timing the live scan (expect 4 to 27 s).

## 2. Officer labels, so smoke and metal accuracy can be measured (1 hour with one officer)
Nothing can be claimed until real officers label real scans. To start collecting:
1. Farmers (or you, on real plots) scan leaves and tick "Share this result".
2. The officer signs in (`officer1@gmail.com`, or add one at `/admin/team` as `admin1@gmail.com`), opens "Scans to confirm" and labels each scan **before** the app's answer is shown.
3. `/evaluate` then shows agreement with a 95% range and how often the app said "disease" when the officer found something else.

With fewer than about 30 labels the range will be very wide; say the number and the range, never just "it agrees".
**If there are none by the demo, say:** "Smoke and metal accuracy is not measured yet. The blind-labelling tool is built and the first labels are what we collect next."

## 3. Buyers and prices (10 short interviews)
Questions are in [PITCH.md](PITCH.md) (5 farmers, 5 input dealers). Write down what was said, with date and role. Put on the business slide only what someone actually said, quoted, and a count ("3 of 5 dealers said they would pay; amounts ranged from X to Y").
**If none are done by the demo, say:** "Prices are assumptions we have not tested; the first step after today is these interviews."
Do not put a price on a slide that nobody agreed to.

## 4. Disease naming
Measured and not good enough (Gemini 6 of 70, our model 27 of 84), so the app names no disease. Improving that needs more labelled field photos and training time, not a code fix, and the app is designed not to depend on it: the spray advice comes from wind, water and survey evidence.
**Say:** "We measured it, it was not reliable, so we built the product so that it does not need it."

## 5. Rulebook check (read on Dec 20) — decisions for the team
Checked against the Official Rulebook. Fine: Agro category, SDG targets 2.4, 3.9, 12.4 named, repo created Dec 5 (after Nov 25), public, MIT licence, AI tools and outside APIs listed in the README, AI-made images labelled, 20-minute slot (8 demo, 5 pitch, 5 questions).

Two risks the code cannot fix:
- **Commit days (rule 5.2: 8 of the 10 build days, Dec 11–20, each coder from their own account).** Commits exist on Dec 14, 15, 16, 17, 18 and 19, and now Dec 20: 7 days at most, because nothing was committed on Dec 11–13. All commits are from one account; any other member who wrote code must push from their own. Do not backdate. Tell the organizers plainly.
- **Backend code on Dec 5 (rule 5.3).** The first commits on Dec 5 (17:43) contained engine code (plume model, vision-output check, thresholds) before the Dec 11 12:00 start. It was removed at 19:36 the same day (commit d104158) but is still in the public history. Do not rewrite the history; ask the organizers and say what the history holds.

Also: at least two registered members must be physically at BRAC University on Dec 21, or the team is disqualified.

Ask at the 09:00 briefing: may we demo from our own laptop running the app locally, and will there be Wi-Fi? (The rulebook says "live product demo" and "test their live deployment" but names no public address.) Backups if there is no internet: `/demo`, a screen recording of the full demo, and the deck's screenshot slides.
