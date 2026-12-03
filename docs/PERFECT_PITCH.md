# The perfect pitch: master plan

Friday 4 December, presentations 11:00–12:30. 3 minutes. Jury: Škoda HR, Škoda IT and security, 42 Prague.

This file is the plan: what we show, how it is set up, and what we do when something fails. The talk track is in [PITCH.md](PITCH.md) (#28). Likely jury questions are in [QA.md](QA.md) (#150).

## 1. What we show

These are our five strongest points. The demo shows all five live, with real data changing on screen:

| # | Point | What the jury sees |
|---|---|---|
| 1 | **QR meeting** | A juror holds a phone with an HR code. The leader scans it, and the real meeting counts in the journey |
| 2 | **HR dashboard** | The meeting appears at HR. HR sees who is stuck and sends a reminder |
| 3 | **Different paths** | A shop-floor leader and an office leader get different missions |
| 4 | **HR manages leaders** | HR switches Tomáš from shop floor to office, and his path changes |
| 5 | **New missions with AI** | HR types one fact, AI drafts the mission in EN and CS, HR checks and publishes, and Tomáš sees it |

Everything else we built (the scenario games, the assistant with sources, the management view with k-anonymity, Czech and English, two journeys, the tests) goes on one slide: "What else is inside".

## 2. Story

One invented persona: **Tomáš**, a new Meister. The lines build on Diana's draft in PITCH.md.

- **Hook:** "Tomáš was promoted on Friday. On Monday he leads twelve people on the shop floor, and he gets a hundred links and a lot of people to ask. He searches instead of leading."
- **Solution:** "One guided journey instead of searching, with real practice: scenarios, real actions and an assistant. HR configures it without code."
- **Close:** "Tomáš doesn't search, he leads." Next step: an eight-week pilot with one shop-floor team.

## 3. The live demo (target 2:40, hard stop 3:00)

Three browser windows are signed in before we start, so nobody logs in on stage:

- **A** = `demo` (Tomáš), on the path
- **B** = `hr`, on the HR dashboard
- **C** = `admin`, on the editor with "Draft with AI" in view

The juror phone is signed in as `hr`, with **My QR code** ready.

| Time | Window | Beat | Point |
|---|---|---|---|
| 0:00 | Slide 1 | Hook | – |
| 0:20 | Slide 2 | Solution in one sentence | – |
| 0:30 | A | Tomáš's path: shop-floor missions, XP, rank, streak. "HR set his profile, so he never fills in a form." | 3 |
| 0:40 | A + juror | "You are Tomáš's HR partner." The juror shows the QR code, Tomáš scans it with the laptop camera: **Meeting confirmed**, then **Finish** (only Finish completes the mission, so HR sees it) | 1 |
| 1:00 | B | Tomáš's row: open meetings −1, active now. Show the stuck list, then **Send reminder** | 2 |
| 1:20 | B, then A | HR opens Tomáš and switches him to office, then Save. In A, reload: **his path changes** | 3, 4 |
| 1:45 | C, then A | HR types a fact and clicks **Draft with AI**. Show EN and CS side by side, publish, then Save. In A, reload: the **new mission is on his path** | 5 |
| 2:15 | Slide 3 | "What else is inside", one line on feasibility, close and pilot | – |
| 2:40 | – | Buffer | – |

What we leave out on stage:

- **Boot & Wasser and the other scenario games.** They are on slide 3 and in the backup video, and we show them in Q&A.
- **Optional, only if rehearsal leaves 15 s:** Spot the Hazard (level 1, **Open again**). Tap two hazards and the scene fixes itself. It was built at the hackathon, so it is our strongest innovation glimpse.
- **The level test, the assistant and the manager login.** Q&A only.

## 4. What must be built or fixed first

These are owned by the team. Issues without an owner are free to take.

| Issue | Why the demo needs it | Point |
|---|---|---|
| #134 (changed scope) | The `demo` seed must stop at the HR meeting, so the meeting is next on stage, not Boot & Wasser | 1 |
| #156 | The HR dashboard refreshes by itself, so live data appears without a reload | 2 |
| #157 | `make demo-reset` puts users, progress, meetings and the journey back to the start, in one command | all |
| #158 | An automated check that clicks the whole demo route, so we know it works before every rehearsal | all |
| #136 | Draft with AI: the labels contradict each other, the CS draft is still English, and the result is out of view | 5 |
| #135 | Test accounts at the top of the HR list look like dev data | 2 |
| #132 | Sprint card text is invisible, and it says "37 min" | 3 |
| #141 | Gemini key on the demo laptop, `npm run llm:check` | 5 |
| #137 | Header at 375 px: the juror phone shows the HR code | 1 |

## 5. Fallback plan

Every beat has a plan B that keeps the story going. The rule: if a step hangs for more than 5 seconds, use plan B and say the line.

| Beat | Plan A | Plan B | Plan C |
|---|---|---|---|
| QR meeting | Laptop camera scans the juror's QR | Juror reads the 6-digit code, the clicker types it ("works without a camera too") | The backup video at this beat |
| HR dashboard | Auto-refresh shows the change | Reload the page | The seeded cohort still shows stuck leaders and reminders |
| Path changes | Switch Tomáš's profile live | Window D already open as `leader` (office) next to `meister` (shop floor): "two leaders, two paths" | The backup video |
| AI mission | Gemini drafts with the key | Without the key, or when it is slow, the mock draft appears from the same fact. Say "AI optional, HR always reviews" | A hidden mission prepared in the journey: show it, publish, Save |
| Anything, network down | Phone hotspot | The app runs locally without internet (only the AI is lost) | The backup video, with timestamps per beat |

## 6. Setup on the demo laptop (Friday 10:00)

1. Pull `main`. Run `make setup` and `make ingest` (organizer files in `data/raw`). Put the key in `.env`, then run `npm run llm:check`.
2. `make demo-reset` (#157). Run the automated route check (#158): it must pass.
3. `make run`. Open windows A, B and C (and D for plan B), signed in. Zoom 125 %.
4. Juror phone: on the hotspot, signed in as `hr`, battery full.
5. Backup video open in a player, paused at 0:00.
6. After every rehearsal: `make demo-reset`.

## 7. Slides

There are three slides plus one hidden slide. The demo is the pitch.

1. **Hook:** "A hundred links. Twelve people. Monday."
2. **Solution:** path, practice, assistant, no code.
3. **What else is inside**, with 8 short items:
   - scenario games (Boot & Wasser, Spot the Hazard, Leadership Dilemma)
   - assistant with sources
   - management view, groups of 5 or more only
   - Czech and English
   - two journeys
   - one command to start
   - tested rules
   - privacy enforced in code

   Then the close and the pilot.
4. **Hidden, for Q&A:** architecture. JSON storage becomes a database, demo login becomes SSO, Gemini becomes your own model (one sentence, no personal data).

NotebookLM (#151): upload only our own text, never organizer files. Use it for slide text and a hostile Q&A drill. No audio overview.

## 8. Issue chain

| # | Step | Blocked by |
|---|---|---|
| #144 | This plan | – |
| #148 | Juror moment: QR first, code as plan B, rehearsed with a second phone | #144 |
| #150 | Jury Q&A sheet | #144 |
| #149 | Final script (target 2:40) | #148, and the fixes in section 4 |
| #151 | Slides with NotebookLM | #149, #150 |
| #152 | Rehearsal with fallbacks, venue test, backup video | #151 |

Dropped: guest accounts, tunnel and join screen (#145, #146, #147). The juror moment replaces them with less risk. #114 is replaced by this plan and #149.

## 9. Do not claim

- **Leaders rating missions:** there is no rating button yet (#162). Ratings on the dashboards come from the synthetic cohort.
- **"Create mission" from Missing topics:** not connected yet (#161).
- **Live updates without reload:** only after #156.

## 10. Definition of done

- The automated route check passes on the demo laptop.
- The full route runs in about 2:40 twice in a row, with a timer and a non-developer watching.
- Every plan B was tried once in rehearsal: code instead of QR, reload, window D, mock draft.
- `make demo-reset` brings everything back to the start in one command.
- The backup video is recorded and open in a player.
