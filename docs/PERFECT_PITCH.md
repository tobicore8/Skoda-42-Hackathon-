# The perfect pitch: master plan

Friday 4 December. Submit by 10:30, presentations 11:00–12:30. **5 minutes, with a pre-recorded demo video.** Jury: Škoda HR, Škoda IT and security, 42 Prague.

This file is the plan: the timed script, the shot list for the video, how we record it, the fallback and the Q&A prep. The talk track is in [PITCH.md](PITCH.md) (#28). Q&A and slides are #149.

## 1. Organizer rules we follow

- 5:00 total: **30 s team, 60 s problem, 180 s solution, 30 s future**.
- The demo is **pre-recorded**. No live demo, no freestyle, no apologizing, not defensive.
- 1–2 speakers. The whole team stands up for Q&A.
- Every part points at one of the 5 criteria: Relevance, Innovation, Feasibility and technical quality, Presentation, Gamification and UX.
- Keep time. Submit on time (10:30).

## 2. What we show

Our five must-show points. All five are in the video:

| # | Point | What the jury sees |
|---|---|---|
| 1 | **QR meeting** | The leader scans the HR partner's QR code, and a real meeting counts in the journey |
| 2 | **HR dashboard** | The meeting shows up at HR, with who is active and who is stuck |
| 3 | **Different paths** | Shop floor and office, first-time and experienced leaders get different missions |
| 4 | **HR manages leaders** | Stuck list, reminder nudge, profile switch, and the management view with groups of 5 or more only |
| 5 | **New missions with AI** | HR types one fact, AI drafts it in EN and CS, HR reviews and publishes, the leader sees it |

Everything else (scenario games, assistant with sources, Czech and English, two journeys, tests) gets one short shot or one line.

Persona: **Eva**, a new Meister (invented). The `demo` account plays her: its seeded name is Eva Horáková, so the script matches the screen without a code change (#164).

## 3. Timed script (5:00)

Speaker 1 = team, problem, future. Speaker 2 = solution and the video voiceover. Lines in quotes are said exactly.

| Time | Part | Who | Slide or screen | Line | Criterion |
|---|---|---|---|---|---|
| 0:00–0:30 | Team | 1 | Slide 1: team and roles | One line per person. "We built a guided journey for new leaders at Škoda." | Presentation |
| 0:30–1:30 | Problem | 1 | Slide 2: "A hundred links. Twelve people. Monday." | "Eva was promoted on Friday. On Monday she leads twelve people on the shop floor. She gets a hundred links and a lot of people to ask. She searches instead of leading." Then why it matters: a slow start, HR cannot see who is stuck, content gets outdated. | Relevance |
| 1:30–1:45 | Solution | 2 | Slide 3: one sentence | "One guided journey instead of searching, with real practice: scenarios, real actions and an AI assistant. HR configures it without code." | Relevance |
| 1:45–4:15 | Demo video | recorded voiceover | Slide 4: video (section 4) | Shots 1–8 | All five |
| 4:15–4:30 | Solution close | 2 | Slide 5: "What else is inside" | "Everything you saw runs with one command, in Czech and English, even without our AI key. Privacy is enforced in code." | Feasibility |
| 4:30–5:00 | Future | 1 | Slide 6: three steps | "To make it real: one, an eight-week pilot with one shop-floor team. Two, Škoda SSO and your own AI model behind the same interface. Three, HR builds the first real journey with the AI builder. Eva doesn't search, she leads." | Feasibility |

Target 4:50, so we keep 10 s buffer. If the video runs long, cut shot 8 first.

## 4. Shot list for the video (target 2:30, max 2:40)

Record each shot separately and cut them together. Record the voiceover over the final cut, so timing never depends on a live speaker. Cut every login, reload and wait.

| # | Sec | Screen | Account | What is clicked | Voiceover | Point |
|---|---|---|---|---|---|---|
| 1 | 15 | Path, Your first 90 days | `demo` | Open the path. Show the game bar (streak, XP, AI button) and scroll the path | "This is Eva's journey. HR set her profile, first-time and shop floor, so she never fills in a form. Short missions, XP and a daily streak." | 3 |
| 2 | 25 | HR meeting mission | `demo`, phone as `hr` | Open the HR meeting: instruction and talking points. Scan the QR from the phone's **My QR code**. **Meeting confirmed**, then **Finish** | "Some missions happen in real life. Eva meets her HR partner and scans the partner's code. The real meeting now counts in her journey." | 1 |
| 3 | 25 | HR dashboard | `hr` | Overview: Eva active, her open meetings 0. Scroll to **Leaders who need a nudge**, click **Send reminder** on the first row (not on a "(dev)" row until #172 is merged) | "HR sees the meeting right away. HR also sees who is stuck, and sends a nudge with one click." | 2, 4 |
| 4 | 25 | HR leader detail, then path | `hr`, then `demo` | Search Eva, **View**, **In the office**, **Save profile**. Cut to her path: Level 1 shows **Safety basics in the office** instead of the shop-floor version, Level 3 ends with **The Leadership Dilemma**. Record this **after** shots 1–3: the switch reopens Boot & Wasser (office version) | "One switch, and Eva gets the office path: office safety instead of the shop floor, and a new leadership dilemma. First-time or experienced, office or production: every leader gets their own path." | 3, 4 |
| 5 | 10 | Management dashboard | `manager` | Show the unit table and the privacy note that small units are left out of all numbers | "Managers see only groups of five or more. No names." | 4 |
| 6 | 30 | Admin editor, Draft with AI | `admin` | Admin opens straight in **Edit journey**; **Draft with AI** is at the bottom. Pick a matching source unit, type **Article**, type our own fact, **Draft with AI**. Keep the **Key sentence** select out of frame (organizer text). Show EN and CS side by side, fix the title if needed, **Move to** "Level 3 · Lessons", **Publish**, **Save** | "New content takes a minute. HR types one fact, AI drafts the mission in English and Czech, HR checks it and publishes. Nothing goes live without HR." | 5 |
| 7 | 10 | Path | `demo` | The new mission sits in Level 3 next to Eva's current step (thanks to **Move to** in shot 6) | "And Eva sees it on her path." | 5 |
| 8 | 10 | Scenario game | `demo` | Spot the Hazard: tap two hazards, the scene fixes itself (or one Boot & Wasser decision) | "She also practises real leadership moments in scenario games." | Innovation |

Total 150 s. Gamification and UX shows in every shot: XP, streak, unlocks, the path.

## 5. Recording setup

Record **after #174 and the UI refresh on `web/174-path-visual` are on `main`**, so the video shows the final look.

Route check results (#152, screenshots in the team's pitch-assets folder): shots 1, 2, 3, 5 and 8 work as written. Order of takes: 1, 2, 3, 5, 8, then 4 (it changes Eva's path), then 6 and 7. Shot 6 needs `make ingest` with the Slack files, otherwise the panel says "No source material yet", and the Gemini key for real Czech (mock mode shows "[K překladu]").

1. Pull `main`. Run `make setup` and `make ingest`. Optional: the Gemini key in `.env`, then `npm run llm:check` (better Czech drafts; mock mode also works).
2. The seeded `demo` has **Boot & Wasser** as the next mission and the HR meeting after it. Before shot 2, play Boot & Wasser off camera (or record it as shot 8), so the meeting is unlocked. #157 can make the reset stop at the meeting instead.
3. Reset the demo data before every take: `make demo-reset` once #157 (PR #181) lands; it also leaves the HR meeting next. Until then `rm -f data/runtime/progress.json data/runtime/meetings.json && make setup` (see [DEMO.md](DEMO.md)). After shot 6, restore the journey with `git checkout config/journeys/`.
4. `make run`, open `http://localhost:5173`. Logins from the README, all with password `changeme`: `demo`, `hr`, `manager`, `admin`. The phone for shot 2 is signed in as `hr`.
5. Browser window **1440 px wide**, zoom 100 % (125 % if text looks small), no bookmarks bar, no other tabs, notifications off.
6. Record each shot separately (QuickTime or OBS), redo bad takes, cut in any editor. Export MP4, 1080p, with the voiceover as the only sound.
7. Before export, check every frame: no `.env`, no key, no terminal, no raw organizer text, only invented names. In shot 6 type our own fact, not a sentence from the organizer files.
8. Keep the video outside the repo: on the laptop, on a USB stick and in the team drive. Embed it in the slides and keep a second copy open in a player.

#152 starts with a route check, so takes do not fail half way.

## 6. Fallback

| Problem | Plan B |
|---|---|
| The video does not play in the slides | Play the file from the player |
| No player works | Screenshot slides, one per shot; speaker 2 reads the voiceover lines live |
| Laptop or projector fails | Second laptop with the same slides and video |
| Running over time | Cut shot 8, then shorten the problem to 45 s |

Never apologize. Say the line and move on.

## 7. Q&A prep

The whole team stands up. Speaker 2 takes technical questions, speaker 1 the rest. Short, honest, not defensive. Tracked in #149.

- **Privacy and GDPR:** synthetic data only, no real people. Reflections stay private to the leader. Managers see only aggregates. Gemini never gets names, ids, progress or events.
- **One-sentence Gemini rule:** at most one sentence of organizer material per request, enforced and tested in code (`src/server/llm.ts`). The knowledge base stays on our server.
- **Mock mode without a key:** the app works the same without a key. The assistant answers from retrieval with sources, and Draft with AI builds the draft from the fact. That is how the README runs it.
- **Boot & Wasser:** the scenario engine existed before the event; the organizers confirmed this is allowed. The platform around it, Spot the Hazard, the QR meeting and the AI builder were built here.
- **Production readiness:** JSON storage becomes a database, demo logins become Škoda SSO, Gemini becomes your own model behind the same interface. Journeys are JSON, so a new journey needs no code.
- **k-anonymity:** units with fewer than 5 leaders are merged; if the group is still under 5 it is left out of every number, totals included. Topics need at least 5 answers.
- **How do you know it works:** unit tests for unlock, XP, scoring, privacy and the LLM rule; one command to start (`make setup`, `make run`).

## 8. Slides

1. Team.
2. Problem: "A hundred links. Twelve people. Monday."
3. Solution in one sentence.
4. Demo video (embedded).
5. What else is inside: scenario games, assistant with sources, groups of 5 or more only, Czech and English, two journeys, one command to start, tested rules, privacy in code.
6. Future: three steps.
7. Hidden: one screenshot per shot (fallback), and the architecture (for Q&A).

NotebookLM: upload only our own text, never organizer files.

## 9. Issues

Three pitch issues:

| # | What | Blocked by |
|---|---|---|
| #144 | This plan (PR #153) | – |
| #152 | Demo video: route check, QR meeting shot, recording, cut | #177, #172 on `main` |
| #149 | Script, slides, Q&A and rehearsal | #152 (video and screenshots) |

Fixes that show in the video: #177 (assistant answers), #172 (HR list), #157 (reset between takes, optional). Done: #174 path background, #136 Draft with AI, #156 HR refresh, #164 persona (Eva).

## 10. Do not claim

- **Leaders rating missions:** there is no rating button yet (#162). Ratings on the dashboards come from the synthetic cohort.
- **"Create mission" from Missing topics:** not connected yet (#161).
- **Live updates without reload:** only after #156.
- **That the video is live:** it is not. Say "a recording of the running app".

## 11. Definition of done

- The video is cut, under 2:40, shows all five points, and every frame is checked.
- The full pitch runs twice in a row under 5:00, with a timer and a non-developer watching.
- The video plays from the slides and from the player on the presentation laptop.
- A screenshot slide exists for every shot.
- Every team member knows the Q&A list.
