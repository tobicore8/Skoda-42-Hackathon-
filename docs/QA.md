# Jury Q&A sheet

For the Q&A after the pitch (#149). The whole team stands up. Speaker 2 takes technical questions, speaker 1 the rest. Answer in two or three sentences, then stop. Never claim what is in "Not done yet" at the end.

Checked against `main` on 4 December. `make test`: 53 test files, 527 tests, all passing.

## Škoda HR

**1. Why gamification for experienced adults who lead people?**
Because new leaders have no time: they get short missions of at most 5 minutes, a clear next step and a visible finish, instead of a hundred links. XP and streaks are light; the real value is the order and the practice (scenario games, real meetings). Proof: the path view, `estMinutes <= 5` in `src/shared/schemas.ts`.

**2. How does HR add or change content without a developer?**
In the admin editor: add, edit, move and hide missions, with English and Czech side by side and validation before saving. With Draft with AI, HR types one fact and gets a draft in EN and CS; nothing goes live until HR publishes it. A whole new journey is one JSON file in `config/journeys/`. Proof: admin view, `src/web/src/admin/`, `POST /api/admin/drafts`.

**3. How does HR know who is stuck and what content works?**
The HR dashboard lists leaders without progress for 7 days, with a reminder button, plus pending meetings and level-test results. It also shows which missions are rated lowest or take longest. Proof: `src/server/hrDashboard.ts` (`STUCK_DAYS = 7`). Reminders are only logged, not sent (see README "Known limitations").

**4. Do office and shop-floor leaders see the same thing?**
No. HR sets each leader's profile (first-time or experienced, office or production) and the path shows only the missions tagged for it. The leader never fills in a form. Proof: `audience` tags in the journeys, `matchesAudience` in `src/engine/`, shot 4 of the video.

**5. How do real-life meetings count?**
The leader scans the other person's QR code, or types their 6-digit code if there is no camera. The server checks the signature and that the other person has the right role (for example HR for the HRBP meeting). Proof: `src/server/meeting.ts`, shot 2 of the video.

## Škoda IT and security

**6. What data goes to Gemini?**
Only the user's question or HR's typed fact, our own prompt, and at most one sentence of the onboarding material. The code refuses a longer excerpt (one sentence, max 300 characters) and the rule has unit tests. No names, user ids, reflections, progress or events are sent, and requests use `store: false`, so Google keeps no history. Proof: `src/server/llm.ts` (`oneSentence`, `MAX_EXCERPT_CHARS`), `src/server/llm.test.ts`.

**7. What happens without an API key, or when Gemini is down?**
The app works the same. The assistant shows the best passage from our own search with its source, and Draft with AI builds the draft from the fact, clearly labelled. A busy model is skipped after 15 seconds and the next one is tried, then the fallback runs. Proof: `llmEnabled()` in `src/server/llm.ts`; the README runs everything without a key.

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
527 unit and API tests in 53 files, run with `make test`: unlock rules, XP, scoring, the one-sentence rule, k-anonymity, auth and meetings. Game rules are pure functions in `src/engine/`, so they are tested without a browser. The app starts with `make setup` and `make run`, no database to install.

**13. What did you build here, and what existed before?**
The Boot & Wasser scenario engine existed before the event; the organizers confirmed on 3 December that this is allowed, and the README credits it. Everything around it was built during the hackathon: the platform, the path, Spot the Hazard, the QR meetings, the dashboards and the AI builder. Proof: README section "Boot & Wasser".

**14. What is the stack and why?**
TypeScript everywhere: React with Vite, a small Express API, JSON files as storage, zod for the shared data contract. One language and no database means judges run it with one command and the team could work in parallel against one contract. Proof: `src/shared/`, `Makefile`.

## Not done yet (say it plainly if asked)

**15. Can leaders rate missions? Can HR turn a missing topic into a mission?**
Ratings: not yet. The server accepts them, but leaders have no rating button yet (#162); the ratings on the dashboards come from the synthetic cohort. Missing topics: yes. "Create mission" opens Draft with AI with the topic prefilled; HR rewrites it as a verified fact and reviews the draft, and only an admin saves or publishes it (#161).
