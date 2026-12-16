# Schedule to Demo Day (flexible)

Rule: commits carry their real date. Work planned for a later day may be done early; nothing is backdated. Code freeze is Dec 21, 2:00 PM.

## Done on Dec 16 (moved forward from Dec 17–18)
- Scan history per plot, repeat-pattern item in the plot plan
- Account page: data export and deletion; health check
- Knowledge library, disease notes and thresholds checked against their sources (FAO, IRRI, DPHE, SRDI, paper abstracts)
- Unsourced district arsenic categories removed; tubewell plots told to test instead
- Pitch deck (`docs/AgroSentinel-pitch.pptx`)
- `/try` tour for judges; per-district table for dealers; "Nearby this week" alerts for farmers; printable note for the agriculture officer

## Open items (any day, in this order)

| # | Item | Who | Blocked on |
|---|---|---|---|
| 1 | Run the demo on a phone: voice, camera, QR code, water-test form, `/try`, officer note print | Team | — |
| 2 | Fix what item 1 finds | Claude | Item 1 |
| 3 | Ask the organisers about the 8-of-10 commit days | Team lead | — |
| 4 | Each coding teammate commits from their own account | Each member | — |
| 5 | Open the deck in PowerPoint; report any text that spills | Team | — |
| 6 | ~~Screenshots for the deck~~ done Dec 16 (`docs/screenshots/`, deck slide 6). Browser end-to-end script `scripts/e2e-browser.mjs` (18 form flows, all passing, run by hand, not in CI) | Claude | — |
| 7 | 5 farmer and 5 dealer interviews (questions in `PITCH.md`) | Team | — |
| 8 | Put interview answers into `PITCH.md` and deck slides 4 and 8 | Claude | Item 7 |
| 9 | Real district arsenic categories | Claude | BGS survey CSV downloaded by the team |
| 10 | Rehearse the 8-minute demo three times (`DEMO_SCRIPT.md`) | Team | Items 1–2 |

## Slots for new work (Dec 17, 18, 19)
Add new items here when they are planned. Keep Dec 20 for fixes and rehearsal only, and Dec 21 morning for polish.

- Dec 17: **free.** All code work planned for Dec 17 was done on Dec 16. Use it for the team items above (phone test, organiser question, interviews, teammates' commits).
- Dec 18: **free.** Same: the Dec 18 code work was done on Dec 16. Fixes found by the phone test go here.
- Dec 19: _(open)_
- Dec 20: fixes from rehearsal, final README check, no new features
- Dec 21: polish until 12:30, freeze at 14:00

## Considered and left out
- A Bangla/English switch: farmer screens already show both languages side by side, and a switch would touch about 90 strings shortly before Demo Day. Revisit after the event.
