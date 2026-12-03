# Issue plan: Škoda hackathon repo

Numbers match the creation order of `scripts/create_issues.sh`. Labels: `area:*`, `size:S/M/L`, `prio:must/should/could`.


## M1 Skeleton (13:00)

### #1 Scaffold on top of the organizer template (extend, do not replace)
`area:platform` `size:S` `prio:must` · depends on: -

Working skeleton everybody can pull in 20 minutes. Template already has Makefile, README, AGENTS.md, .env.example, folder structure. Read AGENTS.md first.

- [ ] `make setup`, `make ingest`, `make run`, `make test`, `make build` all work (template Makefile targets currently exit 1)
- [ ] `make run` starts web (5173) and API (3001) with one command
- [ ] `.gitignore` additionally contains `data/runtime/*` (keep `.gitkeep`); no file may be named `db*.json` (ignored by template)
- [ ] `.env.example` keeps `LLM_API_KEY`, `APP_ADMIN_USER`, `APP_ADMIN_PASSWORD` and adds `APP_LEADER_USER`, `APP_LEADER_PASSWORD`, `JWT_SECRET`, `PORT` (dummy values)
- [ ] Lock file committed, dependencies pinned
- [ ] Footer of the login page contains the exact phrase `the rubber duck has approved this message` (required by AGENTS.md)
- [ ] Theme tokens: Emerald Green #0E3A2F, Electric Green #78FAAE in one CSS file
- [ ] Folders: `src/web`, `src/server`, `src/shared`, `src/modules`, `config/journeys`, `config/prompts`, `data/runtime`

_Note: Lead does this FIRST, alone, then everyone pulls._

### #2 Freeze the data contract: src/shared/types.ts + zod schemas + sample journey.json
`area:platform` `size:S` `prio:must` · depends on: #1

One shared contract so all areas can work in parallel against mocks. See docs/KICKOFF.md section 'Contract'.

- [ ] Types for L10n, Mission (discriminated union per type), Level, Journey, Progress, Event
- [ ] zod schema validates `config/journeys/sample.json`
- [ ] Contract changes only by PR with lead approval (label `contract`)
- [ ] Sample journey has 1 level, 1 mission per type

_Note: Blocks nearly everything. Target: 30 minutes._

### #3 i18n infrastructure (CS/EN) and language switch
`area:platform` `size:S` `prio:must` · depends on: #1

Czech and English are mandatory (slide 5). All UI strings via keys, all content fields as {en, cs}.

- [ ] `useT()` hook, `locales/en.json`, `locales/cs.json`
- [ ] Language switch in header, choice persisted
- [ ] Missing key falls back to EN and logs a warning in dev

### #4 README: fill the template sections + reproducible test logins
`area:docs` `size:S` `prio:must` · depends on: #1

Judges must run it without asking us (golden rule). Keep the template's headings.

- [ ] Team, Prerequisites, Setup, Run pipeline, Run app (URL + test login), Architecture, Known limitations all filled
- [ ] Test logins come from `.env.example` (`APP_ADMIN_*`, `APP_LEADER_*`) and are created by `make setup`
- [ ] No absolute paths anywhere
- [ ] Mention that Boot & Wasser existed before the event (see #5)

### #5 Import Boot & Wasser as module src/modules/boot-wasser
`area:scenario` `size:M` `prio:must` · depends on: #1

Bring the existing scenario game in as a self-contained module. State clearly in README that it is an existing base we built before the event (confirm with organizers).

- [ ] Module builds and its tests run inside the new repo
- [ ] Exposes `<ScenarioPlayer pack role chapter onFinish />` with no router or global state assumptions
- [ ] Own i18n merged into shared locales or kept namespaced
- [ ] Original repo and authors credited in README

_Note: Ask the organizers whether pre-built material is allowed. Do this in the first break._


## M2 Vertical slice (18:00)

### #6 Journey path view (levels, locked/unlocked/done, XP bar)
`area:platform` `size:L` `prio:must` · depends on: #2

The Duolingo-style path. This is the main lever for the criterion 'Gamification & UX'.

- [ ] Mobile-first vertical path, desktop two-column
- [ ] States: locked, available, in progress, done; unlock animation
- [ ] Shows XP, level, streak
- [ ] Reads journey from API, works against sample.json mock

### #7 Mission runner shell + completion + unlock logic
`area:platform` `size:M` `prio:must` · depends on: #2

Opens a mission by type, records completion, unlocks the next ones.

- [ ] `<MissionRunner mission onComplete />` picks renderer by `mission.type`
- [ ] `POST /api/progress/complete` stores time spent and score
- [ ] Unlock logic as pure function with unit tests (requires, level gates)
- [ ] Unknown type shows a clear error card, not a crash

### #8 Progress, XP, badges and streak engine (pure functions + tests)
`area:platform` `size:M` `prio:must` · depends on: #2

Game rules separate from the UI so they can be tested and changed.

- [ ] `applyCompletion(progress, mission, result)` returns new progress
- [ ] XP per mission, level-up thresholds, at least 5 badges (e.g. first mission, first level, all types, 3-day streak, scenario survived)
- [ ] Unit tests for each rule

### #9 Quiz renderer
`area:missions` `size:S` `prio:must` · depends on: #2

Multiple choice with explanation after answer.

- [ ] Config per contract
- [ ] Immediate feedback + explanation
- [ ] Score returned to runner
- [ ] CS/EN

### #10 Article/text renderer and video/podcast embed renderer
`area:missions` `size:S` `prio:must` · depends on: #2

Reading content and media content.

- [ ] Markdown body from L10n field
- [ ] Video via `<video>` or embed URL, podcast via `<audio>`, both with transcript toggle
- [ ] Marks done after scroll end or play end, plus manual 'Mark as done'

### #11 Reflect and Real-life action renderers
`area:missions` `size:S` `prio:must` · depends on: #2

Bridges learning and practice (slide 4: 'Meet your HRBP', 'Write your 3 learnings').

- [ ] Reflect: free text with min length, saved to runtime store, private to user
- [ ] Action: instruction + checkbox or short note as proof, optional due hint
- [ ] Both emit completion

### #12 Discovery task renderer
`area:missions` `size:S` `prio:should` · depends on: #2

'Find the right policy, tool or contact' (slide 4).

- [ ] Question + hint + internal link (synthetic)
- [ ] Answer check against list of accepted keywords or a pick list
- [ ] Hint costs XP

### #13 Scenario mission adapter
`area:scenario` `size:M` `prio:must` · depends on: #5, #7

Connect a mission of type `scenario` to the Boot & Wasser module.

- [ ] Config: `{packId, role, chapterId}`
- [ ] Result mapped to XP and score (survived, final metrics)
- [ ] Capsizing does not block the journey: retry allowed, XP reduced
- [ ] Shop and office roles both selectable via config

### #14 Admin API: auth, GET/PUT journey, validation
`area:admin` `size:M` `prio:must` · depends on: #2

Persistence for the admin view. Files in `config/journeys/*.json` are the source of truth.

- [ ] Login with the seeded test users, role `admin` required for PUT
- [ ] PUT validates with zod and rejects invalid journeys with readable errors
- [ ] Atomic file write, last version kept as `.bak`
- [ ] Create new journey (`POST /api/journeys`)

### #15 Seed journey 1: 'First 90 days' (synthetic, CS + EN)
`area:content` `size:L` `prio:must` · depends on: #2

Content that shows every mission type on slide 3 topics. Synthetic only, no real Škoda or personal data.

- [ ] 3 levels, each 4-5 short tasks (2-4 min) plus a final test; every mission type at least once
- [ ] Topics: role clarity and expectations, vacation/overtime/appraisal, Škoda Space and ŠkoPilot (generic wording), safety, stakeholders
- [ ] Each mission has `audience` tags for personalization
- [ ] Validates against schema

_Note: Split by level across two people. Czech by a native speaker if available._

### #28 Level final test: pass/fail, retry and review of weak topics
`area:platform` `size:M` `prio:must` · depends on: #7, #9

Each level ends with a test (Level.finalTest). Duolingo-style: short tasks, then a check.

- [ ] Level counts as done only when passScore reached
- [ ] onFail=retry restarts the test, onFail=review shows the lessons whose questions were missed first
- [ ] Result stored in Progress.levelResults (score, passed, attempts)
- [ ] Unit tests for scoring and unlock of next level
- [ ] Scenario mission can be part of a finalTest (boss level)


## M3 Feature complete (23:00)

### #16 Admin UI: add, replace, move, hide missions; reorder levels
`area:admin` `size:L` `prio:must` · depends on: #14, #7

Slide 5: 'Admin view to add, replace or move content'.

- [ ] Table/tree of levels and missions with drag or up/down move
- [ ] Add mission by type with a form generated from the type's config schema
- [ ] Edit text in both languages side by side
- [ ] Live validation, preview button opens the mission in runner
- [ ] Save writes via API; changes visible to a leader immediately

### #17 Personalization: onboarding questions filter the path
`area:platform` `size:M` `prio:should` · depends on: #6, #15

First-time vs experienced leader, and office vs production (Teamsprecher/Meister).

- [ ] 3 questions at first login: experience, environment, top priority topic
- [ ] Missions are filtered or reordered by `audience` tags
- [ ] Profile editable later, path updates

### #18 Slack ingest pipeline (pipelines/) -> data/processed/knowledge.json
`area:ai` `size:M` `prio:must` · depends on: -

Required by the IT guidelines: raw files unchanged in data/raw, pipeline generates processed data.

- [ ] `make ingest` reads data/raw/*, chunks text, writes knowledge.json with source reference per chunk
- [ ] Never copies raw text into committed files (data/processed is gitignored and regenerated)
- [ ] Idempotent, documented in README
- [ ] Handles empty data/raw gracefully

_Note: Look at the actual Slack files first and report format and content to the team._

### #19 AI assistant: chat panel + assistant mission
`area:ai` `size:L` `prio:must` · depends on: #18

The 'AI / digital assistant interaction' format. Must work for judges without our keys.

- [ ] `POST /api/assistant` retrieves top chunks from knowledge.json and answers with citations
- [ ] If `LLM_API_KEY` is set: call the model with prompt from `config/prompts/assistant.md`; otherwise retrieval-only answer from the best chunks
- [ ] Assistant mission type: task is to ask the assistant something and act on it (e.g. find the right contact)
- [ ] Rate limit and 'no answer' behaviour; never invents policies

### #20 Event log + analytics dashboard (completion, time, feedback)
`area:analytics` `size:M` `prio:should` · depends on: #7

Slide 2: 'Measurable: completion, time and leader feedback'.

- [ ] Events: mission_started/completed, seconds, thumbs up/down with optional comment
- [ ] Admin dashboard: completion by level, median time per mission, lowest-rated missions
- [ ] Seed script creates synthetic users so the dashboard is not empty

### #21 Second journey: 'Production leader' (Teamsprecher/Meister)
`area:content` `size:M` `prio:should` · depends on: #14, #13

Proves 'Option to create another journey later' and our shopfloor differentiator.

- [ ] Pure JSON plus a few missions, no code changes
- [ ] Uses the shop scenario chapters
- [ ] Journey selector at login

### #22 Mobile/responsive and accessibility pass
`area:platform` `size:M` `prio:should` · depends on: #6

Slide 5: PC/Mobile.

- [ ] Tested at 375 px and desktop
- [ ] Keyboard navigation and visible focus
- [ ] Contrast check

### #23 Mock assets for video and podcast
`area:missions` `size:S` `prio:could` · depends on: -

Short placeholder media so the demo does not show empty players.

- [ ] One short video, one audio file, in `public/media`, no real people or Škoda material
- [ ] Licensed or self-made, noted in README

### #29 Daily sprint home: today's session, daily goal, streak
`area:platform` `size:M` `prio:should` · depends on: #6, #8

Short sprints like Duolingo: 'Today: 3 tasks, about 8 min'.

- [ ] Home shows next tasks, daily goal ring (5 or 10 min), streak
- [ ] One tap continues with the next task
- [ ] Session end shows XP summary and a small celebration
- [ ] Uses Progress.dailyGoalMinutes and todayMinutes


## M4 Polish & submit (Fri 08:00 freeze)

### #24 README final + clean-clone test
`area:docs` `size:S` `prio:must` · depends on: all must

Slide 7: 'clone your repo into an empty folder and run it following only the README'.

- [ ] Done by a team member who did not write the README
- [ ] Test logins, prerequisites, known limitations listed
- [ ] `.env.example` complete

### #25 Smoke test: Safari + mobile + offline + demo route
`area:platform` `size:S` `prio:must` · depends on: -

No surprises on stage.

- [ ] Chrome, Safari and one phone
- [ ] Demo route written in docs/DEMO.md with expected screen per step
- [ ] Fallback: screen recording of the full route stored outside the repo

### #26 Pitch: 3-minute script + slides mapped to the 5 criteria
`area:docs` `size:M` `prio:must` · depends on: -

Presentations 11:00-12:30 on Fri.

- [ ] Problem, solution, live demo, impact in 3 minutes
- [ ] One slide per criterion with the proof point
- [ ] Roles: who speaks, who clicks
- [ ] Rehearsed twice with timer

### #27 Freeze 08:00, tag, repo visibility and collaborators
`area:platform` `size:S` `prio:must` · depends on: -

Submission Fri 10:30, last commit before counts.

- [ ] Feature freeze at 08:00, only fixes after
- [ ] Tag `submission`
- [ ] Repo public or organizers added (GitHub names from Slack)
- [ ] Last commit verified before 10:30
