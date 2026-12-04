# The perfect pitch: master plan

Friday 4 December. Submit by 10:30, presentations 11:00–12:30. **5 minutes, with a pre-recorded demo video.** Jury: Škoda HR, Škoda IT and security, 42 Prague.

This file is the plan: the timed script, the shot list for the video, how we record it, the fallback and the Q&A prep. The talk track is in [PITCH.md](PITCH.md) (#28). The full Q&A sheet is #150.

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
| 3 | 25 | HR dashboard | `hr` | Overview: Eva active, open meetings −1. Scroll to the stuck list, click **Send reminder** | "HR sees the meeting right away. HR also sees who is stuck, and sends a nudge with one click." | 2, 4 |
| 4 | 25 | HR leader detail, then path | `hr`, then `demo` | Open Eva, switch her to office, Save. Cut to her path and point at the change: Spot the Hazard is gone, Leadership Dilemma is there | "One switch, and Eva gets the office path. First-time or experienced, office or production: every leader gets their own path." | 3, 4 |
| 5 | 10 | Management dashboard | `manager` | Show the unit table and the note that small units are merged | "Managers see only groups of five or more. No names." | 4 |
| 6 | 30 | Admin editor, Draft with AI | `admin` | Type one fact, **Draft with AI**. Show EN and CS side by side, fix one Czech word, publish, Save | "New content takes a minute. HR types one fact, AI drafts the mission in English and Czech, HR checks it and publishes. Nothing goes live without HR." | 5 |
| 7 | 10 | Path | `demo` | The new mission is on the path (check where it lands before recording; if it is not visible to `demo`, show it published in the admin editor instead) | "And Eva sees it on her path." | 5 |
| 8 | 10 | Scenario game | `demo` | Spot the Hazard: tap two hazards, the scene fixes itself (or one Boot & Wasser decision) | "She also practises real leadership moments in scenario games." | Innovation |

Total 150 s. Gamification and UX shows in every shot: XP, streak, unlocks, the path.

## 5. Recording setup

Record **after #174 and the UI refresh on `web/174-path-visual` are on `main`**, so the video shows the final look.

1. Pull `main`. Run `make setup` and `make ingest`. Optional: the Gemini key in `.env`, then `npm run llm:check` (better Czech drafts; mock mode also works).
2. The seeded `demo` has **Boot & Wasser** as the next mission and the HR meeting after it. Before shot 2, play Boot & Wasser off camera (or record it as shot 8), so the meeting is unlocked. #157 can make the reset stop at the meeting instead.
3. Reset the demo data before every take: `make demo-reset` once #157 lands, until then `rm -f data/runtime/progress.json data/runtime/meetings.json && make setup` (see [DEMO.md](DEMO.md)). After shot 6, restore the journey with `git checkout config/journeys/`.
4. `make run`, open `http://localhost:5173`. Logins from the README, all with password `changeme`: `demo`, `hr`, `manager`, `admin`. The phone for shot 2 is signed in as `hr`.
5. Browser window **1440 px wide**, zoom 100 % (125 % if text looks small), no bookmarks bar, no other tabs, notifications off.
6. Record each shot separately (QuickTime or OBS), redo bad takes, cut in any editor. Export MP4, 1080p, with the voiceover as the only sound.
7. Before export, check every frame: no `.env`, no key, no terminal, no raw organizer text, only invented names. In shot 6 type our own fact, not a sentence from the organizer files.
8. Keep the video outside the repo: on the laptop, on a USB stick and in the team drive. Embed it in the slides and keep a second copy open in a player.

#158 checks the route before recording, so takes do not fail half way.

## 6. Fallback

| Problem | Plan B |
|---|---|
| The video does not play in the slides | Play the file from the player |
| No player works | Screenshot slides, one per shot; speaker 2 reads the voiceover lines live |
| Laptop or projector fails | Second laptop with the same slides and video |
| Running over time | Cut shot 8, then shorten the problem to 45 s |

Never apologize. Say the line and move on.

## 7. Q&A prep

The whole team stands up. Speaker 2 takes technical questions, speaker 1 the rest. Short, honest, not defensive. Full sheet: #150.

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

NotebookLM (#151): upload only our own text, never organizer files.

## 9. Issue chain

| # | Step | Blocked by |
|---|---|---|
| #144 | This plan | – |
| #158 | Route works for recording | the fixes below |
| #148 | QR meeting shot (shot 2), with a phone as `hr` | #158 |
| #152 | Record and cut the video, rehearse, venue playback test | #174, #148, #158 |
| #149 | Final 5:00 script | #152 |
| #150 | Q&A sheet | #144 |
| #151 | Slides, with screenshot fallback | #149, #150 |

Fixes that show in the video: #174 (path background), #136 (Draft with AI), #135 (HR list), #164 (persona name), #157 (reset between takes). #156 (HR auto-refresh) is no longer needed for the pitch, because the video cuts the reload.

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
