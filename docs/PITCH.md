# Pitch: 3 minutes, mapped to the 5 criteria

Presentations are on Friday 4 December, 11:00–12:30. Draft written Thursday 3 December. Update the "Ready?" column before you rehearse: only show what works. If a step is not ready, cut it from the demo and say less, do not fake it.

## Roles

| Role | Who | Does |
|---|---|---|
| Speaker | TODO | Talks, keeps time |
| Clicker | TODO | Drives the demo laptop, follows the route below |
| Backup | TODO | Holds the phone for the QR step, has the screen recording ready |

Rule: the speaker never touches the laptop, the clicker never talks over the speaker.

## The 3 minutes

Times are a budget. Total 3:00. The demo is the biggest block.

| Time | Part | Say (short) | Show |
|---|---|---|---|
| 0:00–0:20 | Problem | "A new leader gets a hundred links and a lot of people to ask. They search instead of lead." | One slide: the problem in one line |
| 0:20–0:40 | Solution | "One guided journey instead of searching, with real practice: scenarios, real actions and an assistant. HR configures it without code." | One slide: pitch line and 4 words (path, practice, assistant, no code) |
| 0:40–2:30 | Live demo | see route | see route |
| 2:30–3:00 | Impact | "HR sees who is stuck and which content works. Management sees only aggregates. Another journey is one file." | One slide: the 5 proof points below |

## Demo route (150 seconds)

Full steps, expected screens and the smoke matrix are in [`docs/DEMO.md`](DEMO.md)
(#27). Short version:

| # | Seconds | Step | Ready? |
|---|---|---|---|
| 1 | 15 | Sign in as the leader. Answer the two onboarding questions. The path appears, filtered for the answers | Onboarding is in PR #56 (closed, needs re-opening) |
| 2 | 20 | Finish a short article. XP bar moves, next node unlocks | Yes |
| 3 | 15 | Mini-game "Who do I call?" | Yes |
| 4 | 15 | Quiz, then the level test | Quiz yes; level test PR #70 open |
| 5 | 15 | Scenario Boot & Wasser | Blocked: needs the original source (#6, #15) |
| 6 | 10 | Meeting mission, QR scan on a second phone | Not started (#33) |
| 7 | 10 | Ask the assistant, answer with a source | Yes (#21, works without a key too) |
| 8 | 10 | HR dashboard, then management dashboard (small units hidden) | Not started (#35, #36) |
| 9 | 15 | Admin: move a mission, switch the language, add a mission in EN and CS | Yes (#18, language switch) |

The route above is the target. Cut steps from the bottom of the "Ready?" column that are still "Not started" at the 08:00 freeze, and spend the time on the steps that work.

## One proof point per criterion

Evaluation has 5 criteria, 25 points. One sentence each, one slide each, or one slide with five lines.

| Criterion | Proof point | Where to see it |
|---|---|---|
| Relevance | Built from the sponsors' brief: new direct supervisors, office and shop floor, Czech and English | Two journeys ("First 90 days" planned, "Production leader" done), language switch |
| Innovation | Real-life practice inside the app: scenario game, QR-verified meetings, AI assistant that cites sources | Scenario and meeting steps of the route (when ready) |
| Feasibility and technical quality | One command to run, no database, a validated data contract, game rules as tested pure functions | `make setup && make run`; `make test` |
| Presentation | 3 minutes, one story, recorded fallback | This script, the screen recording |
| Gamification and UX | Duolingo-style path, XP, ranks, streaks, badges, 5-minute tasks, level tests | Path view and XP bar in the demo |

Privacy line for the jury (one sentence): "Management only ever sees aggregates, and units with fewer than 5 leaders are hidden." Say it only if the management dashboard (#36) is shown.

## Before you go on stage

- [ ] Clean clone runs from the README (#26)
- [ ] Screen recording of the full route saved outside the repo (#27)
- [ ] Phone charged, on the same Wi-Fi, code fallback for the meeting step tested
- [ ] Browser zoom set so text is readable from the back of the room
- [ ] Czech strings of the demo route read by a Czech speaker
- [ ] No raw Slack text, real names or real data on any slide
- [ ] Rehearsed twice with a timer (write the times here: ____ and ____)
