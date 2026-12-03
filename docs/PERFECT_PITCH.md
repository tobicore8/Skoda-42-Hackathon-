# The perfect pitch: plan

Friday 4 December, presentations 11:00–12:30. 3 minutes. Jury: Škoda HR, Škoda IT and security, 42 Prague.

This file is the plan: what we show, why, and what is still missing. The talk track and slides are in [PITCH.md](PITCH.md) (#28). The click-by-click route is in [DEMO.md](DEMO.md). Likely jury questions are in [QA.md](QA.md) (#150).

Inputs: four research reports (criteria, live demo audit, pitch craft, jury Q&A) and a second opinion from Gemini. Guiding idea: **few moving parts, nothing we have to rush.**

## 1. The idea in one line

One juror becomes part of the demo. Before we start, we hand a Škoda HR juror a phone that is already signed in as `hr`. In the middle of the demo we say: "You are Tomáš's HR Business Partner today. Please read him your code." The meeting is confirmed live, and a few seconds later the HR dashboard counts it.

Everyone else keeps their eyes on the screen. There is no new code, no public link and no typing by jurors.

## 2. Story

One invented persona carries the whole pitch: **Tomáš**, a new Meister on his first shift. He has twelve people, a running line, and nobody to ask who approves overtime. His onboarding is a pile of links.

The lines build on Diana's draft in [PITCH.md](PITCH.md), so the team already knows them:

- **Hook:** "Tomáš was promoted on Friday. On Monday he leads twelve people on the shop floor, and he gets a hundred links and a lot of people to ask. He searches instead of leading."
- **Solution:** "One guided journey instead of searching, with real practice: scenarios, real actions and an assistant. HR configures it without code."
- **Impact:** "HR sees who is stuck and which content works. Management sees only aggregates. Another journey is one file."
- **Close:** "Tomáš doesn't search, he leads." Then one next step: an eight-week pilot with one shop-floor team.

Rules from the research:

- Problem, solution, demo, impact.
- Show only what works.
- Name every judging criterion out loud once.
- Say one honest limit.
- End on the persona and a next step, not on "any questions?".

## 3. Timeline (target 2:40, hard stop 3:00)

| Time | Who | Beat | Screen | Criterion |
|---|---|---|---|---|
| 0:00 | Speaker | Hook | Slide 1 | Relevance |
| 0:15 | Speaker | Solution | Slide 2 | – |
| 0:25 | Clicker, window A | Leader `demo`: the path is filtered by the profile HR set (first-time, production), with XP and rank | Path view | Relevance, Gamification and UX |
| 0:35 | Clicker | Boot & Wasser, 2 scenarios on the fixed path (B, then C), then Finish. Say one line: "A scenario game one of us built before the event, now one mission type in our platform." | Scenario | Innovation |
| 1:05 | Juror + clicker | **The juror reads the HRBP code**, the clicker types it: "Meeting confirmed" | Meeting | Real-life action |
| 1:20 | Clicker | Level 3 test: on one question, "Not sure? Ask the assistant" (prepared). Short answer with its source, then finish the test: "Level passed" | Assistant, level test | Data accuracy, Gamification and UX |
| 1:40 | Clicker, window B | HR dashboard: Finished +1, open meetings −1, the nudge list, Send reminder | HR dashboard | Measurable |
| 2:00 | Speaker | Feasibility in 15 s: "One command to run, a tested data contract, the one-sentence AI rule and k-anonymity enforced in code. Today it is a prototype; in production it plugs into Škoda SSO and your own model." | Slide 3 | Feasibility and technical quality |
| 2:15 | Speaker | Impact line, then close: five criteria, five words, pilot next step | Slide 3 | – |
| 2:40 | – | Buffer (20 s) | – | – |

**Optional, only if a rehearsal runs under 2:20:** admin "Draft with AI" in a tab that is already open and scrolled (20 s). Otherwise say one sentence: "HR adds or changes missions without code; a new journey is one file."

What we cut:

- the meister mini-game and the third scenario
- the manager login: the privacy line goes on slide 3
- the language switch: one Czech screen in the backup video is enough
- moving missions, any `make` command, and the `dev` account

The leader part ends on a success screen ("Meeting confirmed" or "Level passed"), never on "No tasks ready right now".

## 4. Calm rules for stage

- Both windows are signed in before we start: A = `demo` on the path view, B = `hr` on the overview. Zoom is 125 %.
- Every click path is fixed and rehearsed: Boot & Wasser answers B, then C. We know the assistant question and its answer.
- There is only one live AI call (the assistant). The admin AI step is optional.
- Each step has a fallback line, so nobody improvises (section 8).
- Speaker and clicker have separate jobs: the speaker never touches the laptop, and the clicker never talks over the speaker. The backup person holds the backup video.
- If something hangs for more than 5 seconds, we say one line and move on to the next beat.

## 5. The juror moment

Before 11:00, ask one HR juror whether they will play Tomáš's HRBP for 15 seconds. Hand them a team phone, signed in as `hr`, with **My QR code** open and the code big. Use our own hotspot, not the venue Wi-Fi.

At 1:05 the speaker says "You are Tomáš's HR Business Partner, please read him your code". The juror reads the 6 digits and the clicker types them.

The code changes every minute and is valid for about two. Open **My QR code** on the phone only a moment before the beat. If the juror says no, the backup person plays the HRBP the same way.

**Optional extra for Q&A:** a "try it yourself" QR on slide 3, through a Cloudflare tunnel with guest accounts (#145, #146, #147). Only do this if it is ready and the organizers agree to a public link, because through the assistant it could show organizer material. Guests should only play missions. This is a bonus. The pitch never depends on it.

## 6. AI on stage

We present with the real Gemini key (#141). On the demo laptop only, put the fast model first: `LLM_MODEL=gemini-3.5-flash-lite,gemini-3.8-flash`. It answered in about 1 s on 3 Dec, while the other model was often busy.

We prepare one assistant question that gives a good, short answer (a vacation question works well). If Gemini is slow, the retrieval answer is the fallback, and it must look clean too (#133). We never present a long AI answer as typical, because the one-sentence rule keeps answers short.

## 7. Slides

There are three slides plus one hidden slide. The demo is the pitch.

1. **Hook:** "A hundred links. Twelve people. Monday." (Tomáš's first shift)
2. **Solution:** Diana's four words: path, practice, assistant, no code.
3. **Close:** five criteria with one proof each (including the privacy line), and "Next step: an eight-week pilot with one team". Add the optional try-it QR.
4. **Hidden, for Q&A:** architecture. Web app, then API with a validated contract. JSON storage becomes a database, demo login becomes SSO, Gemini becomes your own model (one sentence, no personal data).

Big text, no UI screenshots, DESIGN.md colours.

**NotebookLM (#151):**

- Upload **only our own text**: this file, QA.md, README sections and the research summaries. Never organizer slides or `data/raw/`: at most one sentence of their material may go to Google AI.
- Use it for two things:
  - very short slide copy (about 15 words per slide);
  - a hostile Q&A drill: "Act as a Škoda IT security lead and an HR director, grill us on every weak spot".
- Skip the audio overview for the pitch.

## 8. Risk plan

| Risk | Plan |
|---|---|
| Wi-Fi down | Phone hotspot for the laptop and the juror phone. Without a network the laptop demo still works, and the assistant shows the retrieval answer |
| Gemini slow or busy | The fast model is first. Fallback is the retrieval answer with its source (#133). Say "the assistant also works without AI" and move on |
| Juror declines | The backup person plays the HRBP with the same phone |
| Code expired | Reopen **My QR code**: a new code appears at once |
| Demo route broken | The demo seed must open the level 3 test (#134). Click the full route once before 10:30 |
| Anything else | Backup video with timestamps per beat. "Switching to the recording", and the story goes on |

## 9. Fix first: visible on stage

These are owned by the team, not by this plan's chain, and they come before any extra:

1. demo seed (#134)
2. sprint card text (#132)
3. assistant fallback and source label (#133)
4. test accounts at the top of the HR list (#135)
5. AI key setup (#141)

Then:

- 375 px header (#137), which matters for the juror phone
- Draft with AI labels (#136)
- manager privacy proof (#139)
- polish (#138)
- journey-complete moment (#140)

Fact check before stage: run `make test` for the current test count, and use one number everywhere. The manager page's "active in 7 days" and HR's "stuck" count measure different things (#139). Have the one-line explanation ready.

## 10. Issue chain

| # | Step | Blocked by | Priority |
|---|---|---|---|
| #144 | This plan | – | must |
| #150 | Jury Q&A sheet `docs/QA.md` | #144 | must |
| #148 | Juror HRBP moment, rehearsed with a second phone (optional self-play noted) | #144 | must |
| #149 | Final script (target 2:40), aligned with PITCH.md: its route still starts as `meister` and lists outdated "Ready?" values; the plan uses `demo` | #148 | must |
| #151 | Slides with NotebookLM | #149, #150 | should |
| #152 | Rehearsal, venue test, backup video | #151 | must |
| #145 | Guest juror accounts (optional Q&A extra) | #144 | could |
| #146 | Cloudflare tunnel (optional Q&A extra) | #144 | could |
| #147 | Join screen with QR (optional Q&A extra) | #145, #146 | could |

## 11. Definition of done

- The full route runs in about 2:40 twice in a row, with a timer and a non-developer watching.
- The juror moment was rehearsed with a second phone on the hotspot.
- The assistant was rehearsed with the key, and the fallback was seen once.
- The backup video is recorded and open in a player.
- Every team member knows the five Q&A answers by heart.
