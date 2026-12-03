# Hackathon project: New Leader Journey

A gamified onboarding platform for new people leaders at Škoda Auto. Built at the Škoda × 42 Prague hackathon, 3–4 December 2026.

## Concept

**Who it is for:** new direct supervisors, that is leaders with their own direct reports, in the office and on the shop floor. Project managers and roles that lead without formal authority are out of scope, as agreed with the sponsors. On the shop floor the target is the team lead (Meister or foreman). The team coordinator (Teamsprecher) is one level below the team lead and is not a user of the tool.

New leaders get one guided journey instead of searching across systems and departments. The journey is a path of short Duolingo-style tasks of at most 5 minutes each. Every level ends with a test that unlocks the next level. Between lessons there are mini-games, such as matching situations to the right contact. A scenario game (Boot & Wasser) lets leaders practise real team situations. Real-life meetings, for example with the HR Business Partner, are confirmed by scanning the other person's QR code. An AI assistant answers questions from the provided onboarding material and names its sources. HR configures the content in an admin view without code. An HR dashboard shows who is stuck and which content works. A management dashboard shows aggregated results only.

## Tracks

Example journeys we plan to ship. Another journey is one JSON file in `config/journeys/`.

- **First 90 days** (office): role clarity, team, HR processes, digital tools, key contacts.
- **Production leader** (shop floor, team lead: Meister or foreman): shift teams, working with the team coordinators, safety, and the Boot & Wasser scenario game.

`config/journeys/sample.json` holds one mission of every type for development, including both mini-game variants. `config/journeys/production-leader.json` is the shop-floor journey (2 levels, synthetic content, EN and CS).

## Roles and test logins

`make setup` creates these synthetic logins from `.env`. The defaults come from `.env.example`.

| Role | What the role is for | Username | Password |
|---|---|---|---|
| leader | Follows the journey | `leader` | `changeme` |
| hr | HR dashboard | `hr` | `changeme` |
| manager | Management dashboard, aggregates only | `manager` | `changeme` |
| admin | Edits journeys and missions | `admin` | `changeme` |

These are dummy credentials for local testing only. To change them, edit `.env` and run `make setup` again. Today every role signs in to the same start page. Role-based views come with issue #32.

## Status

Only features that work today are marked Done. Each PR updates its row.

| Feature | Status | Issue |
|---|---|---|
| Scaffold: `make setup / ingest / run / test / build` | Done | #1 |
| Data contract, zod schemas, sample journey with all 11 mission types | Done | #3 |
| Login with seeded test users for the 4 roles | Done | #32 |
| Role-based views and API role checks | Planned | #32 |
| CS/EN language switch (choice is remembered) | Done | #4 |
| Boot & Wasser module | Planned | #6 |
| Journey path view with levels, locks and XP bar | Done | #7 |
| Mission runner, completion and unlock logic (mission types without a renderer show 'Mark as done') | Done | #8 |
| XP, ranks, badges and day streak (rules and a simple display; XP bar and animations come with #7) | Done | #9 |
| Quiz renderer (feedback and explanation per answer, score 0..1 to the runner) | Done | #11 |
| Article, video and podcast renderers | Done | #12 |
| Reflect and real-life action renderers (private notes in `data/runtime/notes.json`) | Done | #13 |
| Discovery task renderer | Planned | #14 |
| Scenario mission adapter | Planned | #15 |
| Level final test with retry and review | Planned | #30 |
| Mini-games (match and sort) | Done | #34 |
| Meeting mission with QR verification | Planned | #33 |
| Admin API: create and replace journeys (zod-validated, atomic write, `.bak`) | Done | #16 |
| Admin UI: move, hide, add (form per type), remove missions, reorder levels, EN/CS side by side, live validation, preview | Done | #18 |
| Journey 'First 90 days' | Planned | #17 |
| Journey 'Production leader' (`config/journeys/production-leader.json`, pure JSON) | Done | #23 |
| Personalization (first-time or experienced, office or production) | Planned | #19 |
| Ingest pipeline: decks and scripts to knowledge chunks with sources, personal data masked | Done | #20 |
| Gemini client with timeout, model fallback and one-sentence limit (no feature uses it yet) | Done | #39 |
| AI assistant with sources (Gemini, retrieval fallback) | Done | #21 |
| Contract fields for sources, drafts and AI origin | Done | #40 |
| AI mission builder for HR (Gemini drafts EN/CS, HR publishes) | Planned | #41 |
| Quiz help: 'Not sure? Ask the assistant' | Planned | #42 |
| Sources shown under missions | Planned | #43 |
| Event log (`POST /api/events`, `data/runtime/events.jsonl`) and synthetic cohort of 40 leaders | Done | #22 |
| HR dashboard | Planned | #35 |
| Management dashboard (aggregated, small units hidden) | Planned | #36 |
| Daily sprint home | Planned | #31 |
| Mobile and accessibility pass: skip link, visible focus, 44 px touch targets, field contrast, small-screen layout (checked by code and contrast numbers, not yet on a real phone) | Done | #24 |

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
3. Run setup. It installs pinned dependencies with `npm ci`, copies `.env.example` to `.env` if `.env` does not exist, and seeds the test logins into `data/runtime/users.json`. It also seeds a synthetic cohort of 40 invented leaders in 3 units over 8 weeks (`cohort-*` users, progress and events), so the dashboards are never empty. These users cannot log in. Running setup again replaces only the cohort data. A warning that `esbuild` or `fsevents` install scripts are not covered by `allowScripts` is harmless if setup exits successfully.
   ```sh
   make setup
   ```
4. Run the ingest pipeline:
   ```sh
   make ingest
   ```
   With no files in `data/raw/`, it creates an empty knowledge base and exits successfully. The journey still works, while the assistant can only show its no-answer response.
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

- URL: http://localhost:5173 (the API runs on http://localhost:3001; the web app forwards `/api` to it)
- Test login: `leader` / `changeme`. All roles are listed under [Roles and test logins](#roles-and-test-logins).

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
src/server/     Express API: login, journeys (admin create/replace), progress, events, notes, AI assistant. Auth with node:crypto (scrypt, signed tokens).
src/web/        React + Vite app: login, start page, the journey path and the mission runner.
src/modules/    Self-contained modules, e.g. the Boot & Wasser scenario engine (planned).
config/         Journeys as JSON (committed, edited by the admin UI later), prompts.
pipelines/      make ingest: data/raw/ -> data/processed/.
scripts/        Seed script for test logins; GitHub issue creation script.
data/           raw/ (Slack files), processed/ (generated), runtime/ (users, progress). All gitignored.
```

Data flow: journeys are loaded from `config/journeys/*.json` and validated with the zod schema on every read. A journey that fails validation is skipped and logged, so one bad file cannot break the app. Users and progress are stored in `data/runtime/` (`users.json`, `progress.json`). The server checks the unlock rules before it saves a completion, so a locked mission cannot be completed.

AI assistant (`POST /api/assistant`, signed in): search runs on our server over `data/processed/knowledge.json` (keyword ranking, no key needed). It picks the one best sentence of the material. With `LLM_API_KEY` set, Gemini gets only the question and that one sentence (organizer rule, enforced in `src/server/llm.ts`), and answers in English or Czech, labelled "AI answer" with its source. For a Czech question, or an English one whose words are not in the material, Gemini first turns the question alone into English search words. Without a key, or when Gemini is busy or slow, the app shows the best passage with its source. Questions are not stored or logged. 10 questions per minute per user. The prompt is in `config/prompts/assistant.md`. After `make ingest` the server picks up the new knowledge base without a restart.

Admin API (role `admin`): `POST /api/journeys` creates a journey, `PUT /api/journeys/:id` replaces one. Both validate with the zod schema and answer 400 with a readable `message` on errors. Writes are atomic (temp file + rename) and keep the previous version as `config/journeys/<id>.json.bak` (gitignored). Journeys saved this way change committed files: commit them if you want to keep them. A save is also refused when a level's final test has no published, visible mission, because leaders could never pass that level. Journey ids are lowercase letters, digits and dashes, at most 64 characters.

Reading journeys (`GET /api/journeys`, `GET /api/journeys/:id`) needs a login. Only `admin` and `hr` receive drafts and hidden missions; for everyone else they are removed from the journey, so draft quiz answers never reach a leader.

## Team workflow

- Work by GitHub issue. One issue per person at a time. Branch `area/short-name`, small PRs with `Closes #<n>`.
- The plan is in [docs/KICKOFF.md](docs/KICKOFF.md) and [docs/ISSUES.md](docs/ISSUES.md). Read them first.
- The data contract in `src/shared/` is shared by everyone. Change it only in a PR labelled `contract` with lead approval.
- Before merging: `make build && make test`. Update your row in [Status](#status).

## Boot & Wasser

Boot & Wasser is a scenario game that existed before the hackathon. It will be integrated as a self-contained module in `src/modules/boot-wasser` (issue #6) and is one mission type inside the platform, not the whole product. Everything else was built during the event.

## Known limitations

- Most features are still planned. See [Status](#status).
- All roles see the same start page after sign-in. Role-based views come with #32.
- The AI assistant sees one sentence of the material per question (organizer rule). Answers can be short or partial; the source label shows where to read more. The material is English, so without a key Czech questions work only for common words and the passage is shown in English.
- Gemini models are sometimes busy (503); the next model in `LLM_MODEL` is tried, so an answer can take several seconds.
- The vacation video is not transcribed, so it is not in the knowledge base.
- Discovery, scenario and meeting missions have no player yet (#14, #15, #33). Until then the runner offers 'Mark as done', so the unlock flow can be tried.
- A level is passed only once the level test is scored (#30). Until then the next level stays locked.
- The path view has no daily-goal ring yet (#31).
- Media: `src/web/public/media/sample-podcast.m4a` exists (system text-to-speech, self-made). `sample-video.mp4` does not exist yet: run `sh scripts/make-mock-media.sh` on a Mac with ffmpeg installed to create it (#25).
- Login tokens are signed with `JWT_SECRET` and last 12 hours. There is no logout on the server side. This is fine for a local demo but not for production.
- The language switch covers UI text and mission content. The organizer
  material quoted by the assistant stays in its original language.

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
