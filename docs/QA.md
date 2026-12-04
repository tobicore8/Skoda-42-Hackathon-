# Jury Q&A sheet

For the Q&A after the pitch (#149). The whole team stands up. Speaker 2 takes technical questions, speaker 1 the rest. Answer in two or three sentences, then stop. Never claim what is in "Not done yet" at the end.

Checked against `main` on 4 December. `make test`: 53 test files, 575 tests, all passing.

## Škoda HR

**1. Why gamification for experienced adults who lead people?**
Because new leaders have no time: they get short missions of at most 5 minutes, a clear next step and a visible finish, instead of a hundred links. XP and streaks are light; the real value is the order and the practice (scenario games, real meetings). Proof: the path view, `estMinutes <= 5` in `src/shared/schemas.ts`.

**2. How does HR add or change content without a developer?**
In the admin editor: add, edit, move and hide missions, with English and Czech side by side and validation before saving. With Draft with AI, a person types one fact and gets a draft in EN and CS. The `hr` login can create drafts, but only an `admin` (the content admin) edits, saves and publishes; nothing reaches leaders before that. A whole new journey is one JSON file in `config/journeys/`. Proof: admin view, `src/web/src/admin/`, `POST /api/admin/drafts` (hr and admin), `PUT /api/journeys/:id` (admin only).

**3. How does HR know who is stuck and what content works?**
The HR dashboard lists leaders without progress for 7 days, with a reminder button, plus pending meetings and level-test results. It also shows which missions are rated lowest or take longest. Proof: `src/server/hrDashboard.ts` (`STUCK_DAYS = 7`). The reminder is a logged trigger, ready to connect to email or Teams; nothing is sent today (see README "Known limitations").

**4. Do office and shop-floor leaders see the same thing?**
Partly. HR sets each leader's profile (first-time or experienced, office or production) and the path shows only the missions tagged for it. The leader never fills in a form. The real difference today is office vs production: 5 of 24 missions in the seed journey differ (safety basics and some scenarios). First-time vs experienced is supported by the same rules, but only 1 mission differs in the seed journey; HR can add more without code. Proof: `audience` tags in `config/journeys/first-90-days.json`, `matchesAudience` in `src/engine/audience.ts`, shot 4 of the video.

**5. How do real-life meetings count?**
The leader scans the other person's QR code, or types their 6-digit code if there is no camera. The server checks the signature and that the other person has the right role (for example HR for the HRBP meeting). The 6-digit code changes every minute; the QR is static today (see question 16). Proof: `src/server/meeting.ts`, shot 2 of the video.

## Škoda IT and security

**6. What data goes to Gemini?**
Only the user's question or HR's typed fact, our own prompt and mission text, and the 3 best matching passages of the onboarding material. The organizers allowed one sentence on 3 Dec and lifted that limit on 4 Dec; the code still caps organizer material at 6,000 characters per request, with unit tests. No names, user ids, reflections, progress or events are sent by the app, and requests use `store: false`, so Google keeps no history. One gap: text a person types is sent as typed, with no name scrubbing yet (see question 17). Proof: `src/server/llm.ts` (`MAX_MATERIAL_CHARS`), `src/server/screen.ts` (what the screen text leaves out), `src/server/llm.test.ts`, `src/server/screen.test.ts`.

**7. What happens without an API key, or when Gemini is down?**
The app still runs, with simpler results. The assistant shows the best passage from our own search with its source (English excerpts, even for Czech questions), and Draft with AI builds a plain draft template from the fact, with Czech marked "[K překladu]" (to translate). A busy model is skipped after 15 seconds and the next one is tried, then the fallback runs. Proof: `llmEnabled()` in `src/server/llm.ts`, `src/server/drafts.ts`; the README runs everything without a key.

**8. GDPR: who can see what about a leader?**
All data is synthetic, no real people. Reflections and action notes are private to the leader; even HR's leader view shows level results and times, not notes. Managers see only aggregates per unit, no names. Proof: notes routes in `src/server/app.ts`, `src/server/management.ts`.

**9. How exactly does the management view protect small teams?**
A unit with fewer than 5 leaders is never shown on its own. Small units are merged; if the merged group is still under 5, it is left out of every number, totals included, so nobody can subtract their way to a small team. Topic scores appear only with at least 5 answers. Proof: `K_ANONYMITY = 5` in `src/server/management.ts`, `src/server/management.test.ts`.

**10. Is this production-ready?**
It is a working prototype with production in mind. Three swaps make it real: JSON files become a database, demo logins become Škoda SSO, and Gemini becomes your own model behind the same interface (only one function in `llm.ts` knows about Gemini). Known gaps are listed honestly in the README, for example quiz scores are computed in the browser today (#120).

**11. Where is the AI key, and what is logged?**
The key lives only in `.env` on the server, never in the browser or git. The LLM log holds model, time, token count and outcome, never the prompt. Assistant questions are not stored; when there is no answer, only a short normalized topic is logged, and HR sees it only once 2 different people asked. Proof: `src/server/llm.ts`, `src/server/missingTopics.ts` (`MIN_ASKERS = 2`).

## 42 Prague

**12. How do you know it works?**
575 unit and API tests in 53 files, run with `make test`: unlock rules, XP, scoring, the material cap and screen text, k-anonymity, auth and meetings. Game rules are pure functions in `src/engine/`, so they are tested without a browser. There are no browser tests yet, and the phone check is still open (question 22). The app starts with `make setup`, `make ingest` and `make run`, no database to install.

**13. What did you build here, and what existed before?**
The Boot & Wasser scenario engine existed before the event; the organizers confirmed on 3 December that this is allowed, and the README credits it. Everything around it was built during the hackathon: the platform, the path, Spot the Hazard, the QR meetings, the dashboards and the AI builder. Proof: README section "Boot & Wasser".

**14. What is the stack and why?**
TypeScript everywhere: React with Vite, a small Express API, JSON files as storage, zod for the shared data contract. One language and no database means judges run it with three Make commands and the team could work in parallel against one contract. Proof: `src/shared/`, `Makefile`.

## Not done yet (say it plainly if asked)

**15. Can leaders rate missions? Can HR turn a missing topic into a mission?**
Ratings: yes. After finishing a mission a leader can give thumbs up or down; the server checks the mission is done and counts one rating per leader and mission (#198). The ratings history on the dashboards is mostly the synthetic cohort. Missing topics: yes. "Create mission" opens Draft with AI with the topic prefilled; HR rewrites it as a verified fact and reviews the draft, and only an admin saves or publishes it (#161).

## Hard questions (be honest, do not dodge)

**16. [Škoda IT/Security] Your meeting QR code never expires—what stops someone from sharing a screenshot so everyone skips the real meeting?**
True today: the QR payload is a static HMAC of the partner's user ID, so a shared screenshot would still validate (`src/server/meeting.ts`). Our 6-digit fallback code already rotates every minute with a 2-minute window (`CODE_STEP_MS = 60_000`, `CODE_STEPS_ACCEPTED = 2`). Before a pilot, putting that same 1-minute time step into the QR signature and showing it live on screen closes the loophole in a few lines.

**17. [Škoda IT/Security] What if Eva types a real employee's name and disciplinary issue into the assistant, or HR types a name into Draft with AI?**
Redaction runs only during `make ingest` on source files (`pipelines/knowledge.ts`), so free text typed into the assistant or Draft with AI goes to Gemini unredacted today (`src/server/assistant.ts`, `src/server/drafts.ts`). Also, an unanswered question logs a normalized topic (up to 60 characters) and shows it to HR if two users ask the same thing (`src/server/app.ts`, `src/server/missingTopics.ts`). Production swaps Gemini for Škoda's internal model behind `callGemini()` in `src/server/llm.ts` and adds input PII scrubbing before any model call or event log.

**18. [Škoda IT/Security] Shop-floor Meisters share shift terminals and lack work phones—your token stays in `localStorage` for 12 hours with no server-side logout, and QR needs HTTPS. How does Eva use this safely?**
Without HTTPS or a phone camera, Eva already confirms meetings on any browser using the rotating 6-digit code (`src/web/src/runner/renderers/MeetingRenderer.tsx`). Today's login token lasts 12 hours in `localStorage` with no server-side revocation (`src/server/auth.ts`, `src/web/src/api.ts`). A shop-floor rollout replaces it with Škoda SSO, short idle timeouts and server-side session revocation on shared terminals.

**19. [Škoda HR] Works council (Odbory KOVO) will challenge individual monitoring—why does HR see every leader's name, test attempts and exact seconds per mission?**
Today HR sees individual progress, test attempts and stuck status on the overview (`GET /api/hr/overview`), and per-level results plus mission seconds and scores in the leader detail (`GET /api/hr/leaders/:id`), while reflections and action notes stay strictly private (`src/server/hrDashboard.ts`, `src/server/app.ts`). Individual HR tracking is still an open GDPR and Odbory KOVO decision. Before a pilot, the `hr`-only leader detail endpoint and individual rows can be switched off—leaving unit aggregates with `k >= 5`—or gated by KOVO agreement.

**20. [Škoda HR] You said HR configures journeys without code, yet the `hr` login cannot open the journey editor or save changes—only `admin` can. Why?**
`POST /api/admin/drafts` and `GET /api/admin/sources` already accept the `hr` role, and HR can open Draft with AI in draft-only review mode from missing topics (`canPublish={false}` in `src/web/src/admin/AdminPage.tsx`). Opening the full journey editor and saving journeys (`POST /api/journeys`, `PUT /api/journeys/:id`) are locked to `admin` as a prototype safeguard (`src/server/app.ts`, `src/web/src/App.tsx`). In a pilot, HR content owners either get the `admin` role or use a two-step workflow where HR drafts and a content admin publishes.

**21. [Škoda HR] How many missions actually change for experienced vs first-time leaders?**
The rules in `src/engine/audience.ts` support all four profile combinations, but in the seeded *First 90 days* journey only 1 intro article differs by experience, while office and production differ in several missions (safety basics, scenarios). Strategy and finance now have their own Level 4 "Goals and budget" (#202), and topics without missions are hidden on the leader home (#197). HR can add more tailored missions without code.

**22. [42 Prague] You cite 575 passing tests, yet there are zero browser or DOM tests and mobile was never tested on a real phone—how do you know the UI and QR scanner work?**
Our 575 Vitest tests run in Node and cover the pure game engine, Zod schemas, privacy rules, retrieval and the Express API (`vitest.config.ts`). Mobile layout and contrast were checked in code and desktop browsers, not yet on physical phones (`README.md`). Before a pilot we would run the real-device smoke matrix in `docs/DEMO.md` on iOS and Android and add Playwright end-to-end tests for the core leader and QR flows.

**23. [42 Prague] With keyword BM25 search on English slides, doesn't the assistant give partial or broken answers—especially in Czech?**
With a key, Gemini first turns every question into 2–6 English search terms (the slides say "requisition", the leader says "hire"), then answers from the 3 best passages plus the mission on screen, and cites the passages it used (`src/server/assistant.ts`). It replies in Czech for Czech questions. Topics the material does not cover get an honest "I don't know, ask your HRBP", and HR sees them as missing topics. Without a key, mock mode falls back to a 26-stem Czech-to-English word list (`CS_HINTS` in `src/server/retrieval.ts`) and returns English excerpts.
