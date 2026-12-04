# The perfect pitch: master plan

Friday 4 December. Submit by 10:30, presentations 11:00–12:30. **5 minutes, with a pre-recorded demo video.** Jury: Škoda HR, Škoda IT and security, 42 Prague.

This file is the plan: the timed script, the shot list for the video, how we record it, the fallback and the Q&A prep. The talk track is in [PITCH.md](PITCH.md) (#28). Q&A and slides are #149.

## 1. Organizer rules we follow

- 5:00 total: **30 s team, 60 s problem, 180 s solution, 30 s future**. Our plan targets **4:40**, so we keep 20 s of buffer.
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
| 3 | **Different paths** | One profile switch moves Eva from shop floor to office and changes her missions (the rules also support first-time vs experienced, but the seed journey barely uses that) |
| 4 | **HR manages leaders** | Stuck list, a logged reminder trigger, profile switch, and the management view with groups of 5 or more only |
| 5 | **New missions with AI** | A content admin types one fact, AI drafts it in EN and CS, the admin reviews and publishes, the leader sees it. (HR can also draft; only an admin publishes) |

Everything else (scenario games, assistant with sources, Czech and English, two journeys, tests) gets one short shot or one line.

Persona: **Eva**, a new Meister (invented). The `demo` account plays her: its seeded name is Eva Horáková, so the script matches the screen without a code change (#164).

## 3. Timed script (target 4:40)

Speaker 1 = team, problem, future. Speaker 2 = solution and the video voiceover. Lines in quotes are said exactly.

| Time | Part | Who | Slide or screen | Line | Criterion |
|---|---|---|---|---|---|
| 0:00–0:20 | Team | 1 | Slide 1: team and roles | One block: speaker 1 names all five people and their roles, about 4 s each. No separate intros. | Presentation |
| 0:20–1:15 | Problem | 1 | Slide 2: "A hundred links. Twelve people. Monday." | Full text below (about 55 s). | Relevance |
| 1:15–1:30 | Solution | 2 | Slide 3: one sentence | "One guided journey instead of searching, with real practice: scenarios, real actions and an AI assistant. HR configures it without code." | Relevance |
| 1:30–3:55 | Demo video | recorded voiceover | Slide 4: video (section 4) | Shots 1–8 and 4b | All five |
| 3:55–4:10 | Solution close | 2 | Slide 5: "What else is inside" | "It starts locally in three Make commands, runs in Czech and English, and falls back to sourced local search and plain draft templates without an AI key. Privacy is enforced in code." | Feasibility |
| 4:10–4:40 | Future | 1 | Slide 6: three steps | "To make it real: one, an eight-week pilot with one shop-floor team. Two, Škoda SSO and your own AI model behind the same interface. Three, HR builds the first real journey with the AI builder. Five minutes a day, privacy enforced in code, real meetings verified on the floor—so Eva stops searching and starts leading." | Feasibility |

Total 4:40, so we keep 20 s buffer. If the video runs long, shorten shots 1, 5 and 7 first. **Never cut shot 8 (Spot the Hazard) or shot 4b (assistant)**: they are our Innovation and Gamification proof.

**Problem text, speaker 1 (about 55 s, slide 2).** Say it in this order:

> "Friday Eva was a top specialist; Monday she leads twelve people with a hundred links and no map—so we built her first 90 days.
> Here is her Monday. Eva was the best on her line, and on Friday she was promoted. Now twelve people look at her. She gets a hundred links: intranet pages, PDFs, old slide decks. She does not know which one matters first. So she asks around, or she searches instead of leading.
> That has a price. Her start is slow, and every leader starts in a different way. HR cannot see who is stuck. Nobody tells HR which content is out of date, so the links get older and older. And HR spends hours on emails and follow-ups to fix it by hand.
> Eva does not need more links. She needs one clear next step."

The opening line is the first thing we say after the team block. Do not claim facts about Škoda's current tools that we have not checked; keep the problem to Eva's story and HR's missing view.

## 4. Shot list for the video (target 2:25, max 2:35)

Record each shot separately and cut them together. Record the voiceover over the final cut, so timing never depends on a live speaker. Cut every login, reload and wait.

| # | Sec | Screen | Account | What is clicked | Voiceover | Point |
|---|---|---|---|---|---|---|
| 1 | 14 | Path, Your first 90 days | `demo` | Open the path. Show the game bar (streak, XP, AI button) and scroll the path | "This is Eva's journey. HR set her profile, first-time and shop floor, so she never fills in a form. Short missions, XP and a daily streak." | 3 |
| 2 | 25 | HR meeting mission | `demo`, phone as `hr` | Open the HR meeting: instruction and talking points. Scan the QR from the phone's **My QR code**. **Meeting confirmed**, then **Finish** | "Some missions happen in real life. Eva meets her HR partner and scans the partner's code. The real meeting now counts in her journey." | 1 |
| 3 | 18 | HR dashboard | `hr` | Overview: Eva active, her open meetings 0. Scroll to **Leaders who need a nudge**, click **Send reminder** on the first row (not on a "(dev)" row until #172 is merged). Cut every wait | "HR sees the meeting right away. HR also sees who is stuck, and logs a reminder trigger, ready for email or Teams." | 2, 4 |
| 4 | 18 | HR leader detail, then path | `hr`, then `demo` | Search Eva, **View**, **In the office**, **Save profile**. Cut to her path: Level 1 shows **Safety basics in the office** instead of the shop-floor version, Level 3 ends with **The Leadership Dilemma**. Record this **after** shots 1, 2, 3, 4b, 5 and 8: the switch changes Eva's path and reopens Boot & Wasser (office version) | "One switch moves Eva from shop floor to office: office safety basics, and a leadership dilemma at the end. The same profile rules let HR tailor first-time and experienced tracks." | 3, 4 |
| 4b | 10 | Assistant panel | `demo` | Open the **AI button**, ask a short question about the onboarding material (for example about vacation), show the answer and its **source** label. Works in mock mode; with a key the answer is phrased by Gemini | "A leader can also just ask. The assistant answers from our onboarding material and always shows its source." | Innovation |
| 5 | 10 | Management dashboard | `manager` | Show the unit table and the privacy note that small units are left out of all numbers | "Managers see only groups of five or more. No names." | 4 |
| 6 | 30 | Admin editor, Draft with AI | `admin` | Admin opens straight in **Edit journey**; **Draft with AI** is at the bottom. Pick a matching source unit, type **Article**, type our own fact, **Draft with AI**. Keep the **Key sentence** select out of frame (organizer text). Show EN and CS side by side, fix the title if needed, **Move to** "Level 3 · Lessons", **Publish**, **Save** | "New content takes a minute. A content admin types one fact, AI drafts the mission in English and Czech, and nothing reaches leaders until it is reviewed and published." | 5 |
| 7 | 10 | Path | `demo` | The new mission sits in Level 3 next to Eva's current step (thanks to **Move to** in shot 6) | "And Eva sees it on her path." | 5 |
| 8 | 10 | **MUST KEEP** Scenario game | `demo` | Spot the Hazard: tap two hazards, the scene fixes itself (or one Boot & Wasser decision) | "She also practises real leadership moments in scenario games." | Innovation |

Total 145 s (14 + 25 + 18 + 18 + 10 + 10 + 30 + 10 + 10). Shot 6 is crowded: decide the source unit and the fact before recording. Gamification and UX shows in every shot: XP, streak, unlocks, the path.

## 5. Recording setup

Record **after #174 and the UI refresh on `web/174-path-visual` are on `main`**, so the video shows the final look.

Route check results (#152, screenshots in the team's pitch-assets folder): shots 1, 2, 3, 5 and 8 work as written. Order of takes: 1, 2, 3, 4b, 5, 8, then 4 (it changes Eva's path), then 6 and 7. Shot 4b needs `make ingest` with the Slack files, otherwise the assistant has no source to show. Shot 6 needs `make ingest` with the Slack files, otherwise the panel says "No source material yet", and the Gemini key for real Czech (mock mode shows "[K překladu]").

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
| Running over time | Shorten shots 1, 5 and 7, then the problem to 45 s. Never cut shot 8 or 4b |

Never apologize. Say the line and move on.

## 7. Q&A prep

The whole team stands up. Speaker 2 takes technical questions, speaker 1 the rest. Short, honest, not defensive. Tracked in #149.

- **Privacy and GDPR:** synthetic data only, no real people. Reflections stay private to the leader. Managers see only aggregates. The app never sends names, ids, progress or events to Gemini (user-typed text is not scrubbed yet; see [QA.md](QA.md) question 17).
- **Gemini data rule:** only the question, our own mission text and up to 3 matching passages (capped, tested in `src/server/llm.ts`); no names, ids or progress. The organizers lifted their earlier one-sentence limit on 4 Dec. The knowledge base stays on our server.
- **Mock mode without a key:** the app still runs without a key, with simpler results. The assistant returns sourced English excerpts from local search, and Draft with AI builds plain draft templates (Czech fields marked `[K překladu]`). That is how the README runs it.
- **Boot & Wasser:** the scenario engine existed before the event; the organizers confirmed this is allowed. The platform around it, Spot the Hazard, the QR meeting and the AI builder were built here.
- **Production readiness:** JSON storage becomes a database, demo logins become Škoda SSO, Gemini becomes your own model behind the same interface. Journeys are JSON, so a new journey needs no code.
- **k-anonymity:** units with fewer than 5 leaders are merged; if the group is still under 5 it is left out of every number, totals included. Topics need at least 5 answers.
- **How do you know it works:** unit tests for unlock, XP, scoring, privacy and the LLM rule; three Make commands to start (`make setup`, `make ingest`, `make run`). There are no browser tests and no real-phone test yet; say so.
- **Hard questions:** eight tough jury questions with honest answers are in [QA.md](QA.md), questions 16–23.

## 8. Slides

1. Team.
2. Problem: "A hundred links. Twelve people. Monday."
3. Solution in one sentence.
4. Demo video (embedded).
5. What else is inside: scenario games, assistant with sources, groups of 5 or more only, Czech and English, two journeys, three Make commands to start, tested rules, privacy in code.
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
- **Live updates without reload:** only after #156.
- **"One command" or "works the same without a key":** it is three Make commands. Without a key the assistant gives English excerpts with sources and drafts are plain templates (Czech shows "[K překladu]").
- **"HR publishes" or "sends a nudge":** the `hr` login can draft, but only `admin` edits and publishes. The reminder is a logged event, nothing is sent.
- **"Every leader gets their own path by experience":** the rules support it, but only 1 of 24 missions in the seed journey differs by experience; 5 differ by office vs production.
- **That the video is live:** it is not. Say "a recording of the running app".

## 11. Definition of done

- The video is cut, under 2:35, shows all five points, and every frame is checked.
- The full pitch runs twice in a row at about 4:40 (never over 5:00), with a timer and a non-developer watching.
- The video plays from the slides and from the player on the presentation laptop.
- A screenshot slide exists for every shot.
- Every team member knows the Q&A list.
