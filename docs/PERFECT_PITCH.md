# The perfect pitch: plan

Friday 4 December, presentations 11:00–12:30. 3 minutes. Jury: Škoda HR, Škoda IT and security, 42 Prague.

This file is the plan: what we show, why, and what is still missing. The talk track and slides are in [PITCH.md](PITCH.md) (#28). The click-by-click route is in [DEMO.md](DEMO.md). Likely jury questions are in [QA.md](QA.md) (#150).

## 1. The idea in one line

Jurors do not watch a new leader. **They become one**: they scan a QR code, play on their own phone, and a minute later they see themselves on the HR dashboard.

## 2. Story

One invented persona carries the whole pitch: **Tomáš**, a new Meister on his first shift. He has twelve people, a running line, and nobody to ask who handles overtime. His onboarding is a pile of links.

- **Problem:** a new leader searches instead of leading.
- **Solution:** one guided path. Short daily tasks, real practice (scenarios, real meetings) and an assistant that names its source. HR changes it without code.
- **Close:** "Tomáš does not search, he leads." Then one next step: a pilot with one shop-floor team.

Rules from the research:

- Problem, solution, demo, impact.
- Show only what works.
- Name every judging criterion out loud once.
- Say one honest limit.
- End on the persona and a next step, not on "any questions?".

## 3. Timeline (3:00)

| Time | Who | Beat | Screen | Criterion |
|---|---|---|---|---|
| 0:00 | Speaker | Hook: Tomáš, first shift. "Scan this: today you are a new Meister." | Slide with the join QR (#147) | Relevance |
| 0:20 | Speaker | Solution in one sentence | Slide: path, practice, assistant, no code | – |
| 0:30 | Clicker, window A | Leader `demo`: path filtered by the profile HR set, XP, rank | Path view | Gamification and UX |
| 0:40 | Clicker | Boot & Wasser, 2 scenarios with fixed answers: the boat moves, research box | Scenario | Innovation |
| 1:10 | Clicker + backup | Meeting with the HRBP: HR reads the 6-digit code, leader types it | Meeting | Real-life action |
| 1:25 | Clicker | Level test: "Not sure? Ask the assistant". Gemini answers with its source | Assistant | Data accuracy |
| 1:45 | Clicker, window B | HR dashboard: **the jurors appear**. Send one juror a reminder | HR dashboard | Measurable |
| 2:15 | Clicker | Admin: Draft with AI from a typed fact, then publish | Admin | Easy content updates |
| 2:35 | Speaker | Close: five criteria, five words, pilot next step | Close slide | – |
| 2:55 | – | Buffer | – | – |

What we cut:

- the meister mini-game (jurors play it themselves instead)
- the third scenario
- the manager login: say the privacy line on the close slide
- the language switch and moving missions
- any `make` command
- the `dev` account

## 4. The crowd moment

How it works:

1. The demo laptop runs the app. A Cloudflare quick tunnel gives it a public HTTPS address (#146).
2. The join screen shows a big QR code of that address and "sign in as jurorN / changeme" (#147).
3. Jurors sign in with seeded guest accounts `juror1` to `juror8` (#145) and play one short task (decided in #148).
4. At 1:45 the HR dashboard shows them in the cohort. That is the payoff.

Rules:

- Jurors scan at 0:00 and play while we talk. We never wait for them on stage.
- If nobody joins, or the network fails, the demo still works on the laptop alone.
- One username per juror: the login rate limit is 10 wrong tries a minute per username.
- The phone layout must hold up at 375 px (#137).
- Ask the organizers before going public. Through the assistant, a public URL could show organizer material. If needed, guests only play missions.

## 5. AI on stage

We present with the real Gemini key (#141). We prepare one assistant question and one typed fact that are known to give good, short answers. If Gemini is slow or down, the retrieval answer is the fallback, and it must look clean too (#133). We never show a long AI answer as typical: the one-sentence rule keeps answers short.

## 6. Slides

There are few slides. The demo is the pitch.

1. Hook, with the join QR
2. Solution in one line
3. Close: five criteria, five words, next step

Optional: one architecture slide for Q&A ("storage and AI each sit behind one small module").

We draft the slides in NotebookLM (#151) **from our own text only**: this file, QA.md, and README sections. Organizer slides and files from `data/raw/` are never uploaded: at most one sentence of their material may go to Google AI. Slides use big text, no UI screenshots, and DESIGN.md colours.

## 7. Risk plan

| Risk | Plan |
|---|---|
| Wi-Fi down | Phone hotspot. Without any network the laptop demo still works, but the AI and the crowd are lost |
| Gemini slow or busy | Retrieval answer with its source (#133). Say one line, move on |
| Tunnel URL changes | The join screen reads the current URL, so we never print a QR in advance |
| Juror cannot log in | Backup person helps. The demo continues without them |
| Anything breaks | Backup video, with timestamps per beat. "Switching to the recording", and the story goes on |
| Demo route broken | The demo seed must open the level 3 test (#134). Click the full route before 10:30 |

## 8. Known gaps that affect the pitch

Owned by the team, not this chain:

- sprint card text unreadable (#132)
- assistant fallback and source label (#133)
- demo seed (#134)
- test accounts in the HR list (#135)
- Draft with AI labels (#136)
- 375 px header (#137)
- polish (#138)
- manager privacy proof (#139)
- journey-complete moment (#140)
- AI key setup (#141)

## 9. Issue chain

Each step is blocked by the one before it.

| # | Step | Blocked by |
|---|---|---|
| #144 | This plan | – |
| #145 | Guest juror accounts | #144 |
| #146 | Cloudflare tunnel | #144 |
| #147 | Join screen with QR | #145, #146 |
| #148 | Crowd moment end to end with 3 phones | #147 |
| #149 | Final 3:00 script | #148 |
| #150 | Jury Q&A sheet `docs/QA.md` | #144 |
| #151 | Slides with NotebookLM | #149, #150 |
| #152 | Rehearsal, venue test, backup video | #151 |

## 10. Definition of done

- The full route runs in under 2:55 twice in a row, with a timer and a non-developer watching.
- Three phones join through the tunnel and show up on the HR dashboard.
- The assistant and Draft with AI were rehearsed with the key, and the fallback was seen once.
- The backup video is recorded and open in a player.
- Every team member knows the five Q&A answers by heart.
