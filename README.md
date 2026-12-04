# Hackathon project: New Leader Journey

A gamified onboarding platform for new people leaders at Škoda Auto. Built at the Škoda × 42 Prague hackathon, 3–4 December 2026.

## Concept

**Who it is for:** new direct supervisors, that is leaders with their own direct reports, in the office and on the shop floor. Project managers and roles that lead without formal authority are out of scope, as agreed with the sponsors. On the shop floor the target is the team lead (Meister or foreman). The team coordinator (Teamsprecher) is one level below the team lead and is not a user of the tool.

New leaders get one guided journey instead of searching across systems and departments. The journey is a path of short Duolingo-style tasks of at most 5 minutes each. Every level ends with a test that unlocks the next level. Between lessons there are mini-games, such as matching situations to the right contact. A scenario game (Boot & Wasser) lets leaders practise real team situations. Real-life meetings, for example with the HR Business Partner, are confirmed by scanning the other person's QR code. An AI assistant answers questions from the provided onboarding material and names its sources. HR configures the content in an admin view without code. An HR dashboard shows who is stuck and which content works. A management dashboard shows aggregated results only.

## Tracks

Two journeys ship today. Another journey is one JSON file in `config/journeys/`.

- **First 90 days** (office and shop floor, `config/journeys/first-90-days.json`): 4 levels on role clarity and key contacts, vacation, overtime and appraisal, hiring, conflict and safety, and (level 4) goals, change and budget basics. Every mission type is used once or more. The Czech texts still need a check by a native speaker.
- **Production leader** (shop floor, team lead: Meister or foreman): shift teams, working with the team coordinators, safety, and the Boot & Wasser scenario game.

`config/journeys/sample.json` holds one mission of every type for development, including both mini-game variants. `config/journeys/production-leader.json` is the shop-floor journey (2 levels, synthetic content, EN and CS).

## Management dashboard and privacy

Sign in as `manager`: the start page is the management dashboard. It shows only aggregates per unit: no names, no user ids. A unit with fewer than 5 leaders is never shown on its own. Small units are merged into one group; if that group is still under 5 leaders it is left out of every number, including the totals, so a total cannot be used to work out a small unit. Topics need at least 5 quiz answers to appear. "Made progress in the last 7 days" counts mission and level progress in the journey, not logins: the same rule as the HR dashboard's list of leaders who need a nudge. The API is `GET /api/dashboard/management` (role `manager` only). With only the test logins every unit has fewer than 5 leaders, so the page is empty until the synthetic cohort is seeded (`make setup`).
## Meeting missions

Every user has a personal QR code and a 6-digit code (button 'My QR code' in the header). To confirm a meeting, the leader scans the other person's QR code or types their code. The code changes every minute and is accepted for about 2 minutes. The camera needs HTTPS or localhost, so the code works on every device. The other person must have the right role: `hr` is the HR Business Partner, `manager` the manager, `mentor` the mentor, any other leader a peer. Try it with two browsers, one signed in as `leader` and one as `hr`.

## Roles and test logins

`make setup` creates these synthetic logins from `.env`. The defaults come from `.env.example`.

| Role | What the role is for | Username | Password |
|---|---|---|---|
| leader | Follows the journey. Profile: first-time, office | `leader` | `changeme` |
| hr | HR dashboard | `hr` | `changeme` |
| manager | Management dashboard, aggregates only | `manager` | `changeme` |
| admin | Edits journeys and missions | `admin` | `changeme` |
| mentor (a leader) | Confirms mentor and peer meetings. Profile: experienced, office | `mentor` | `changeme` |
| meister (a leader) | A new shop-floor team lead. Profile: first-time, production | `meister` | `changeme` |
| demo (a leader) | First-time production leader. The seed completes the lessons before Boot & Wasser and First tough feedback, so Boot & Wasser and the HRBP meeting can be played live before the Level 3 test. ([docs/DEMO.md](docs/DEMO.md)) | `demo` | `changeme` |
| dev (a leader) | Profile: first-time, office. Includes an in-app **All games: ON / OFF** switch in the header to unlock all published missions and games at runtime without restarting the server. Hidden from the HR and management dashboards, so it never shows up as a leader there | `dev` | `changeme` |

These are dummy credentials for local testing only. To change them, edit `.env` and run `make setup` again. Each role lands on its own home view after login. Leaders are not asked about themselves: HR sets each leader's profile (experience, work environment) in the HR dashboard's leader view, and the path shows only the missions for that profile. The test leaders get theirs from `make setup`.

## Status

Only features that work today are marked Done. Each PR updates its row.

| Feature | Status | Issue |
|---|---|---|
| Scaffold: `make setup / ingest / run / test / build` | Done | #1 |
| Data contract, Zod schemas, sample journey with all 11 mission types and API coverage from leader login to first mission completion | Done | #3 |
| Login, seeded test users, role-based home views and API role checks | Done | #32 |
| CS/EN language switch (choice is remembered) | Done | #4 |
| Boot & Wasser module: engine, 25 scenarios (EN, CS), its original tests | Done | #6 |
| Journey path view with levels, locks and XP bar | Done | #7 |
| Mission runner, completion and unlock logic (mission types without a renderer show 'Mark as done') | Done | #8 |
| XP, ranks, badges and day streak (rules and a simple display; XP bar and animations come with #7) | Done | #9 |
| Quiz renderer (feedback and explanation per answer, score 0..1 to the runner) | Done | #11 |
| Article, video and podcast renderers | Done | #12 |
| Reflect and real-life action renderers (private notes in `data/runtime/notes.json`) | Done | #13 |
| Discovery task renderer (hint lowers the XP to 60%) | Done | #14 |
| Scenario mission: plays 3 scenarios of the team lead or Meister chapter with the boat; a capsized boat gives less XP and can be replayed | Done | #15 |
| Scenario 'The Leadership Dilemma' (pack `leadership-dilemma`): three days, three issues at once, pick what comes first, meters and lessons show the consequences. Level 3 test of 'First 90 days' (boss level), office leaders | Done | - |
| Scenario 'Build Your Dream Team' (pack `dream-team`, topic Team development): pick 4 of 7 colleagues, balance skills, experience and personalities, delegate one task each (a stretch task with a mentor counts as development), debrief with feedback. Level 2 test of 'First 90 days' (boss level), every leader | Done | - |
| Motion and feedback: press feedback on buttons, shake and red border on wrong input, success checks and a 'Mission complete' toast, views slide in the direction of navigation, skeletons and progress bars while loading. Ease-out, 90–450 ms, transform and opacity only, off under reduced motion | Done | - |
| Optional mission ratings feed HR's lowest-rated missions and management's positive rating share | Done | #162 |
| Scenario 'Spot the Hazard' (pack `safety-walk`): interactive flat-vector floorplan walk with 5 safety and compliance hazards (shop floor and office), visual fix states and takeaways. Level 1 test of 'First 90 days' and Level 1 of 'Production leader' | Done | #107 |
| Scenario 'First tough feedback' (pack `feedback-coach`): practise a constructive handover conversation and see clarity and trust change with each choice | Done | #108 |
| Level final test: pass or fail by `passScore`, retry or review of weak topics, result in `levelResults`, next level opens | Done | #30 |
| Mini-games (match and sort) | Done | #34 |
| Meeting mission: scan the other person's QR code or type their 6-digit code; the mission cannot be completed without it | Done | #33 |
| Admin API: create and replace journeys (zod-validated, atomic write, `.bak`) | Done | #16 |
| Admin UI: move, hide, add (form per type), remove missions, reorder levels, EN/CS side by side, live validation, preview | Done | #18 |
| Journey 'First 90 days' | Done | #17 |
| Journey 'Production leader' (`config/journeys/production-leader.json`, pure JSON) | Done | #23 |
| Personalization: HR sets each leader's profile (experience, environment; `PUT /api/hr/leaders/:id/profile`), which filters the path by `audience`. Leaders get no questions | Done | #19 |
| Ingest pipeline: decks and scripts to knowledge chunks with sources, personal data masked | Done | #20 |
| Gemini client with timeout, model fallback and a size cap for organizer material, used by the assistant and Draft with AI | Done | #39 |
| AI assistant with sources (Gemini, retrieval fallback) | Done | #21 |
| Contract fields for sources, drafts and AI origin | Done | #40 |
| AI mission builder: in the admin view pick a source sentence (or type a fact), Gemini drafts a quiz, article or action in EN and CS, HR reviews, publishes and saves. Without a key a plain draft is built from the sentence | Done | #41 |
| Missing topics: unanswered assistant questions shown to HR | Done | #79 |
| Quiz help: 'Not sure? Ask the assistant' | Done | #42 |
| Sources under missions, AI answers and AI drafts (labels only via `GET /api/sources`, one `SourceList` component) | Done | #43 |
| Event log (`POST /api/events`, `data/runtime/events.jsonl`) and synthetic cohort of 40 leaders | Done | #22 |
| HR dashboard (`GET /api/hr/overview`): stuck leaders with a mock reminder, level tests, most asked quiz questions, content quality, unit filter, leader detail for role hr | Done | #35 |
| Management dashboard (aggregated per unit, units under 5 leaders merged or hidden, KPIs, topic gaps, 8-week trend). Side panel to pick a unit, KPI cards with rings, unit comparison chart and a weekly line chart that animate in (transform and opacity only, still under reduced motion) | Done | #36 |
| Daily sprint card on the topic home and full path, with readable text on both | Done | #31, #132 |
| Journey complete: once every level is passed, the home shows a finish panel (journey title, total XP, levels, badges, level-passed illustration) instead of an empty sprint | Done | #140 |
| Mobile and accessibility pass: skip link, visible focus, 44 px touch targets, field contrast, small-screen layout (checked by code and contrast numbers, not yet on a real phone) | Done | #24 |
| Flat illustrations: login hero, level intro and level passed, empty states (journeys, assistant, HR and management dashboards) and the rubber duck mascot | Done | #87 |
| DESIGN.md visual system across all screens (tokens, Inter font, wordmarks, dark path view with score blocks and 4 px path line, tables, forms, assistant avatar, unified focus ring) | Done | #81 |
| Reproducible demo route and Chrome, Safari, phone and offline smoke matrix | Runbook ready; device pass pending | #27 |

## Team & members

- Team: New Leader Journey
- Members (GitHub): @erraii, @eduardotrj, @vasilevadiana, @jasuoh, @tobicore8

## Prerequisites

- Node.js 22.12 or newer (includes npm). Tested with Node 24.
- make
- Nothing else. There is no database and no Docker. All data is stored in JSON files.

## Setup

1. Clone the repository, then open the cloned folder:
   ```sh
   git clone https://github.com/tobicore8/Skoda-42-Hackathon-.git
   cd Skoda-42-Hackathon-
   ```
2. Optional for the local journey: download the provided files from Slack into `data/raw/`. Keep their names and contents unchanged. The app and tests work without these files, but the assistant has no organizer material to retrieve.
3. Run setup. npm may warn about `install-scripts` not covered by `allowScripts` (`esbuild`, `fsevents`); this is harmless. Setup installs pinned dependencies with `npm ci`, creates a new `.env` from `.env.example` with a random `JWT_SECRET`, and seeds the test logins into `data/runtime/users.json`. An existing `.env` is preserved. Setup also seeds a synthetic cohort of 40 invented leaders in 4 units over the 8 weeks before setup runs (Unit D has only 3 leaders, so the management dashboard shows its privacy rule) (`cohort-*` users, progress and events on every journey), so the dashboards are never empty. Run setup again if the cohort looks stale. These users cannot log in. Running setup again replaces only the cohort data.
   ```sh
   make setup
   ```
4. Run the ingest pipeline:
   ```sh
   make ingest
   ```
   With no files in `data/raw/`, it creates an empty knowledge base and exits successfully. The journey still works, while the assistant can only show its no-answer response and the server warns at start.
5. Optional: edit `.env`, for example to set `LLM_API_KEY` (a Google Gemini API key) or other passwords, then run `make setup` again. Without a key the AI features run in mock mode. Check a key with `npm run llm:check` (prints model and time, never the key).

Use synthetic or mock data only. Do not use real Skoda or personal data. Keep secrets in `.env`, never in Git. Document every required variable with a dummy value in `.env.example`.

## Run pipeline

```sh
make ingest
```

Reads the organizer files in `data/raw/` and writes `data/processed/knowledge.json`: 8 topic units (vacation, new hire, and so on), one chunk per slide and per narration section, each with a source label such as "Vacation, slide 3". The challenge brief deck and the video are skipped on purpose. Document metadata is never read, and emails, phone numbers and example names are masked. Running it again gives the same output. With an empty `data/raw/` it writes an empty knowledge base. Details: [pipelines/README.md](pipelines/README.md). Do not edit generated data by hand.

## Run app

```sh
make run
```

- URL: http://localhost:5173 (the API runs on http://localhost:3001; the web app forwards `/api` to it). To move the API, set `PORT` in `.env`. The web port 5173 is fixed: if a port is busy, you get an error, so stop the other program and run `make run` again
- Showroom mode: set `APP_UNLOCK_ALL=true` in `.env` (or the shell) to unlock every published mission, including audience-specific content, later levels and final tests, for testing or a free-roam showroom. Alternatively, sign in as `dev` / `changeme` and use the **All games** switch in the header to toggle it at runtime. Draft and hidden missions stay unavailable, and meeting missions still require verification. Leave `APP_UNLOCK_ALL=false` for normal progression, personalization and the live demo route.
- To try the feedback game directly in showroom mode, sign in as `leader`, open **First 90 days → Culture and values → First tough feedback**, and choose one phrase per step. In normal progression it follows the Level 3 meeting mission.
- Test login: `leader` / `changeme`. All roles are listed under [Roles and test logins](#roles-and-test-logins).
- Leaders land on a general journey when one is available. Its daily sprint shows up to three upcoming tasks, the daily goal and the streak. Start or continue the sprint to open the next task. Below it, the topic dashboard shows topics with missions for the leader's profile and their progress. Locked missions still open in path order. **Show the whole path** switches to the level path. The journey list is available via Back.
- Demo route and release smoke checklist: [docs/DEMO.md](docs/DEMO.md).
- Demo reset: `make demo-reset` (with the app stopped or running) deletes progress, meetings and events in `data/runtime/`, restores `config/journeys/` from git (admin edits are lost) and reseeds. The `demo` login then has the HRBP meeting as its next mission.

Other commands:

```sh
make test    # unit and API tests (vitest)
make build   # type check and production build of the web app
```

## Clean-clone check

Run these commands in an empty folder before a submission:

```sh
git clone https://github.com/tobicore8/Skoda-42-Hackathon-.git
cd Skoda-42-Hackathon-
make setup
make ingest
make build
make test
make run
```

Expected result: setup creates `.env` and synthetic runtime users, ingest works
with or without `data/raw/`, build and tests exit 0, and `make run` serves the
web app at `http://localhost:5173`. Sign in with `leader` / `changeme`, open
the sample journey, complete its first mission and confirm that XP increases
and the next mission unlocks.

## Architecture

TypeScript everywhere, one npm package.

```
src/shared/     Data contract: types.ts and zod schemas.ts. Changes need lead approval.
src/engine/     Game rules as pure functions, used by server and web: unlock state, XP, ranks, streak, badges.
src/server/     Express API: login, journeys (admin create/replace), progress, events, notes, meetings, HR and management dashboards, AI assistant and AI drafts. Auth with node:crypto (scrypt, signed tokens).
src/web/        React + Vite app: login, journey path, mission runner, admin view, HR and management dashboards, assistant.
src/modules/    Self-contained modules, e.g. the Boot & Wasser scenario game (`src/modules/boot-wasser`).
config/         Journeys as JSON (committed, edited by the admin UI), prompts.
pipelines/      make ingest: data/raw/ -> data/processed/.
scripts/        Seed script for test logins; GitHub issue creation script.
data/           raw/ (Slack files), processed/ (generated), runtime/ (users, progress). All gitignored.
```

Data flow: journeys are loaded from `config/journeys/*.json` and validated with the zod schema on every read. A journey that fails validation is skipped and logged, so one bad file cannot break the app. Users and progress are stored in `data/runtime/` (`users.json`, `progress.json`). The server checks the unlock rules before it saves a completion, so a locked mission cannot be completed.

AI assistant (`POST /api/assistant`, signed in): search runs on our server over `data/processed/knowledge.json` (keyword ranking, no key needed). It knows the mission on screen: the browser sends only the mission id, and the server adds that mission's own text (title, summary, article, task; never quiz options, explanations or discovery hints). With `LLM_API_KEY` set, Gemini first turns the question alone into English search words, then gets the question, the screen text and the 3 best matching passages of the material (at most 6,000 characters in all, `src/server/llm.ts`). It answers in English or Czech, labelled "AI answer", and lists the passages it used as sources; an answer from the mission on screen says so. Without a key, or when Gemini is busy or slow, the app shows a short passage with its source when the match is strong enough. Longer questions can match on two distinct terms. Questions are not stored or logged. Only when there is no answer, the server logs the normalized topic (lowercase, no stop words, at most 60 characters) as an `assistant_no_answer` event. 10 questions per minute per user. In a quiz, "Not sure? Ask the assistant" opens the same chat with the quiz question as context (never the answer options); it costs no XP and logs an `assistant_asked` event with the mission and question number only. The prompt is in `config/prompts/assistant.md`. After `make ingest` the server picks up the new knowledge base without a restart.

Admin API (role `admin`): `POST /api/journeys` creates a journey, `PUT /api/journeys/:id` replaces one. Both validate with the zod schema and answer 400 with a readable `message` on errors. Writes are atomic (temp file + rename) and keep the previous version as `config/journeys/<id>.json.bak` (gitignored). Journeys saved this way change committed files: commit them if you want to keep them. A save is also refused when a level's final test has no published, visible mission, because leaders could never pass that level. Journey ids are lowercase letters, digits and dashes, at most 64 characters.

Reading journeys (`GET /api/journeys`, `GET /api/journeys/:id`) needs a login. Only `admin` and `hr` receive drafts and hidden missions; for everyone else they are removed from the journey, so draft quiz answers never reach a leader.

Missing topics (`GET /api/hr/missing-topics`, HR and admin): unanswered topics grouped with count and last asked date, shown only when at least 2 different people asked (no user ids). A topic is a short free-text phrase, so HR may still see a name if 2 people typed the same one. HR and admin see them in a "Missing topics" panel on the home page; `make setup` seeds a few for the demo. **Create mission** opens **Draft with AI** with the topic prefilled. Rewrite it as a verified fact without personal information, then generate a draft. HR can review the draft in the current session. Admins can save it to a journey as a draft and publish it separately.

## Team workflow

- Work by GitHub issue. One issue per person at a time. Branch `area/short-name`, small PRs with `Closes #<n>`.
- The plan is in [docs/KICKOFF.md](docs/KICKOFF.md) and [docs/ISSUES.md](docs/ISSUES.md). Read them first.
- The data contract in `src/shared/` is shared by everyone. Change it only in a PR labelled `contract` with lead approval.
- Before merging: `make build && make test`. Update your row in [Status](#status).

## Boot & Wasser

Boot & Wasser is a scenario game that existed before the hackathon: it was built from 30 Nov 2026 by Tobias (tobicore8) with Claude Code, in the repository `tobicore8/Leadership_INIT`. It is one mission type inside the platform, not the whole product. Everything else was built during the event. The organizers confirmed on 3 Dec 2026 that pre-built material is allowed.

The module `src/modules/boot-wasser` holds its engine, types, the 25 scenarios with English and Czech texts, the research references and its original tests, unchanged apart from import paths (German was left out). New for the platform:

- `parts.ts` and `pack.ts` (#15): a scenario mission `{ packId: 'boot-wasser', role, chapterId }` plays one part of a chapter. `role` is `team-lead` (office) or `meister` (shop floor), the target group; the project-manager, Teamsprecher and senior chapters are not used. A part has at most 3 scenarios, so a mission stays under 5 minutes: `chapter-1` is the first part, `chapter-2` the next.
- Score: a boat that stays afloat scores 0.5 to 1 by the average of Team, Standing and Result; a capsized boat scores 0.25. XP scales with the score, and a replay only adds the gain of a better score.
- `ScenarioPlayer.tsx` and `Boat.tsx`: a new player in our design tokens, no router or global state. It loads only when a scenario mission opens.

All people and the company Nordwerk Automotive in the scenarios are fictional.

## Known limitations

- HR dashboard: reminders are a mock: they are only logged, not sent or deduplicated.
- Mission scores (quiz, scenario, discovery) are computed in the browser and trusted by the server, which averages them into the level-test score; a missing score counts as full marks. Published quizzes also reach the browser with their correct answers. A leader who edits the request could pass a level test without answering. Production would send the answers, score them on the server and keep `correct` out of the leader's journey (#120).
- The AI mission builder drafts quiz, article and real-life action missions (no mini-games). Without a key the draft repeats the source sentence word for word: rewrite it before saving, because `config/journeys/` is committed and must not hold organizer text. Drafts appear in the admin view after `make ingest`. Only the admin login opens the admin view and saves; the draft API also accepts HR for a later HR view. Gemini's Czech summary carries a review mark until a native speaker has checked it and HR removes the mark. A typed fact must be one sentence (organizer rule).
- The AI assistant answers only from the mission on screen and the material. Questions the material does not cover (for example general feedback technique) get "I don't know, ask your HR Business Partner". With a key, an answer takes 3 to 5 seconds (two Gemini calls). The material is English, so without a key Czech questions work only for common words and the passage is shown in English.
- Gemini models are sometimes busy (503); the next model in `LLM_MODEL` is tried, so an answer can take several seconds.
- Sources under missions and AI answers (#43) show the labels from `data/processed/knowledge.json`. Without `make ingest` they show the bare source id (for example `vacation/slide-2`). Labels are English only.
- The vacation video is not transcribed, so it is not in the knowledge base.
- Scenario missions play one part of a chapter, so decisions do not carry over from one scenario mission to the next. The Czech texts new for the journey are marked `TODO: native check` in `src/modules/boot-wasser/strings.ts`.
- In 'First 90 days' level 3, 'The Leadership Dilemma' is part of the level test for office leaders (boss level): their test score is the average of the quiz and the Dilemma. Production leaders take the quiz only.
- In 'First 90 days' level 2, 'Build Your Dream Team' is part of the level test for every leader (boss level), because each level already has its maximum of short tasks. The test score is the average of the quiz and the game.
- Confirming a meeting is limited to 10 tries a minute per leader, so nobody can guess a 6-digit code.
- Signing in is limited to 10 tries a minute per username (a correct login resets the count). The counter is in memory, so a server restart clears it; it is per username, not per IP address.
- Review after a failed test is by topic: the lessons on the same topic as the test missions (the quiz does not report which question was missed).
- Media: `src/web/public/media/sample-podcast.m4a` (system text-to-speech) and `sample-video.mp4` (plain title cards) are self-made placeholders, no third-party material. Recreate them with `sh scripts/make-mock-media.sh` (macOS, needs ffmpeg and Pillow) (#25).
- Illustrations (`src/web/public/illustrations/`): `login-hero.svg`, `empty-journeys.svg`, `empty-answer.svg`, `duck.svg`, `level-intro.svg` and `level-passed.svg` are self-made flat vector SVGs created for this project (CC0 / repository licence) using only the `DESIGN.md` palette. No third-party material.
- App icon (`src/web/public/favicon.svg`, `favicon.ico`): self-made, an emerald square with an electric path node; not the Škoda logo.
- Login tokens are signed with `JWT_SECRET` and last 12 hours. There is no logout on the server side. This is fine for a local demo but not for production.
- The language switch covers UI text and mission content; the organizer material the assistant quotes stays English.

## Working with Git

- Commit and push regularly so the team can share and recover its work.
- Before committing, use `git status` and `git diff` to review changes. Check for secrets, raw data and generated files.
- Commit the code, configuration, prompts, dependency lock files and instructions needed to reproduce the project. Do not rely on local-only settings.
- Coordinate changes with teammates and pull their work regularly. Use branches and pull requests if they help the team.
- If a secret is committed, tell the organizers and revoke or rotate it. Removing it in a later commit does not remove it from Git history.

## Optional design resources

Teams may use these resources for inspiration or create their own design. Using them is not required for the hackathon. If official brand assets are used, follow their applicable usage guidelines.

- [Flow library](https://flow-library.skoda-auto.com/) - a design and component reference.
- [Skoda company logos](https://www.skoda-storyboard.com/en/company-logo/) - official logo assets.
- [Skoda brand guidelines](https://www.slideshare.net/slideshow/brand_guidelines_of_the_company_skoda_-pdf/282813079) - a public copy of the guidelines, including the primary colors:
  - Emerald Green: `#0E3A2F`
  - Electric Green: `#78FAAE`

## Submission

The last commit before Friday 4 December 2026 at 10:30 counts. Make the repository public or give the organizers access as collaborators. Their GitHub usernames are shared on Slack.

Before submission, clone the repository into an empty folder and follow this README to set up and run the project. Provide the Slack files and local environment values as described above.
