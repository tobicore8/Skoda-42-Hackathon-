# Issue plan: Škoda hackathon repo

Numbers are the GitHub issue numbers. #1 (scaffold) was done directly on main, so it has no issue; GitHub gave number 1 to the scaffold fix PR. #2 and #10 are PRs too, and so are #37 and #38. #39-#43 were added on 3 Dec for the Gemini AI features (from PR #10). Labels: `area:*`, `size:S/M/L`, `prio:must/should/could`.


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

### #3 Freeze the data contract: src/shared/types.ts + zod schemas + sample journey.json
`area:platform` `size:S` `prio:must` · depends on: #1

One shared contract so all areas can work in parallel against mocks. See docs/KICKOFF.md section 'Contract'.

- [ ] Types for L10n, Mission (discriminated union, 11 types), Level, Journey, Progress, Role, User, AppEvent
- [ ] zod schema validates `config/journeys/sample.json`
- [ ] Contract changes only by PR with lead approval (label `contract`)
- [ ] Sample journey has 1 level, at least 1 mission of each of the 11 types, and a finalTest

_Note: Blocks nearly everything. Target: 30 minutes._

### #4 i18n infrastructure (CS/EN) and language switch
`area:platform` `size:S` `prio:must` · depends on: #1

Czech and English are mandatory (slide 5). All UI strings via keys, all content fields as {en, cs}.

- [ ] `useT()` hook, `locales/en.json`, `locales/cs.json`
- [ ] Language switch in header, choice persisted
- [ ] Missing key falls back to EN and logs a warning in dev

### #5 README: fill the template sections + reproducible test logins
`area:docs` `size:S` `prio:must` · depends on: #1

Judges must run it without asking us (golden rule). Keep the template's headings.

- [ ] Team, Prerequisites, Setup, Run pipeline, Run app (URL + test login), Architecture, Known limitations all filled
- [ ] Test logins come from `.env.example` (`APP_ADMIN_*`, `APP_LEADER_*`) and are created by `make setup`
- [ ] No absolute paths anywhere
- [ ] Mention that Boot & Wasser existed before the event (see #6)

### #6 Import Boot & Wasser as module src/modules/boot-wasser
`area:scenario` `size:M` `prio:must` · depends on: #1

Bring the existing scenario game in as a self-contained module. State clearly in README that it is an existing base we built before the event (confirm with organizers).

- [ ] Module builds and its tests run inside the new repo
- [ ] Exposes `<ScenarioPlayer pack role chapter onFinish />` with no router or global state assumptions
- [ ] Own i18n merged into shared locales or kept namespaced
- [ ] Original repo and authors credited in README

_Note: Ask the organizers whether pre-built material is allowed. Do this in the first break._


## M2 Vertical slice (18:00)

### #7 Journey path view (levels, locked/unlocked/done, XP bar)
`area:platform` `size:L` `prio:must` · depends on: #3

The Duolingo-style path. This is the main lever for the criterion 'Gamification & UX'.

- [ ] Mobile-first vertical path, desktop two-column
- [ ] States: locked, available, in progress, done; unlock animation
- [ ] Shows XP, level, streak
- [ ] Reads journey from API, works against sample.json mock

### #8 Mission runner shell + completion + unlock logic
`area:platform` `size:M` `prio:must` · depends on: #3

Opens a mission by type, records completion, unlocks the next ones.

- [ ] `<MissionRunner mission onComplete />` picks renderer by `mission.type`
- [ ] `POST /api/progress/complete` stores time spent and score
- [ ] Unlock logic as pure function with unit tests (requires, level gates)
- [ ] Unknown type shows a clear error card, not a crash

### #9 Progress, XP, badges and streak engine (pure functions + tests)
`area:platform` `size:M` `prio:must` · depends on: #3

Game rules separate from the UI so they can be tested and changed.

- [ ] `applyCompletion(progress, mission, result)` returns new progress
- [ ] XP per mission, level-up thresholds, at least 5 badges (e.g. first mission, first level, all types, 3-day streak, scenario survived)
- [ ] Unit tests for each rule

### #11 Quiz renderer
`area:missions` `size:S` `prio:must` · depends on: #3

Multiple choice with explanation after answer.

- [ ] Config per contract
- [ ] Immediate feedback + explanation
- [ ] Score returned to runner
- [ ] CS/EN

### #12 Article/text renderer and video/podcast embed renderer
`area:missions` `size:S` `prio:must` · depends on: #3

Reading content and media content.

- [ ] Markdown body from L10n field
- [ ] Video via `<video>` or embed URL, podcast via `<audio>`, both with transcript toggle
- [ ] Marks done after scroll end or play end, plus manual 'Mark as done'

### #13 Reflect and Real-life action renderers
`area:missions` `size:S` `prio:must` · depends on: #3

Bridges learning and practice (slide 4: 'Meet your HRBP', 'Write your 3 learnings').

- [ ] Reflect: free text with min length, saved to runtime store, private to user
- [ ] Action: instruction + checkbox or short note as proof, optional due hint
- [ ] Both emit completion

### #14 Discovery task renderer
`area:missions` `size:S` `prio:should` · depends on: #3

'Find the right policy, tool or contact' (slide 4).

- [ ] Question + hint + internal link (synthetic)
- [ ] Answer check against list of accepted keywords or a pick list
- [ ] Hint costs XP

### #15 Scenario mission adapter
`area:scenario` `size:M` `prio:must` · depends on: #6, #8

Connect a mission of type `scenario` to the Boot & Wasser module.

- [ ] Config: `{packId, role, chapterId}`
- [ ] Result mapped to XP and score (survived, final metrics)
- [ ] Capsizing does not block the journey: retry allowed, XP reduced
- [ ] Shop and office roles both selectable via config

### #16 Admin API: auth, GET/PUT journey, validation
`area:admin` `size:M` `prio:must` · depends on: #3

Persistence for the admin view. Files in `config/journeys/*.json` are the source of truth.

- [ ] Login with the seeded test users, role `admin` required for PUT
- [ ] PUT validates with zod and rejects invalid journeys with readable errors
- [ ] Atomic file write, last version kept as `.bak`
- [ ] Create new journey (`POST /api/journeys`)

### #17 Seed journey 1: 'First 90 days' (synthetic, CS + EN)
`area:content` `size:L` `prio:must` · depends on: #3

Content that shows every mission type on slide 3 topics. Synthetic only, no real Škoda or personal data.

- [ ] 3 levels, each 4-5 short tasks (2-4 min) plus a final test; every mission type at least once, including one meeting (QR), one minigame and one video
- [ ] Topics: role clarity and expectations, vacation/overtime/appraisal, Škoda Space and ŠkoPilot (generic wording), safety, stakeholders
- [ ] Each mission has `audience` tags for personalization
- [ ] Validates against schema

_Note: Split by level across two people. Czech by a native speaker if available._

### #30 Level final test: pass/fail, retry and review of weak topics
`area:platform` `size:M` `prio:must` · depends on: #8, #11

Each level ends with a test (Level.finalTest). Duolingo-style: short tasks, then a check.

- [ ] Level counts as done only when passScore reached
- [ ] onFail=retry restarts the test, onFail=review shows the lessons whose questions were missed first
- [ ] Result stored in Progress.levelResults (score, passed, attempts)
- [ ] Unit tests for scoring and unlock of next level
- [ ] Scenario mission can be part of a finalTest (boss level)

### #32 Roles and seeded logins: leader, hr, manager, admin
`area:platform` `size:M` `prio:must` · depends on: #1

Four roles with role-based routing. Leaders see the journey, HR and managers see their dashboards, admin edits content.

- [ ] Roles in the contract (`Role`, `User`)
- [ ] Seeded users from .env.example: APP_LEADER_*, APP_HR_*, APP_MANAGER_*, APP_ADMIN_* (dummy passwords, documented in README)
- [ ] Login redirects by role; API enforces role on every protected route
- [ ] Header shows role and language switch

### #33 Meeting mission with QR verification
`area:missions` `size:L` `prio:must` · depends on: #8, #32

Real-life meeting that is proven by scanning the other person's QR code (HRBP, mentor, manager, peer). Slide 4: 'Meet your HR Business Partner'.

- [ ] Every user has a personal QR on their profile (payload `SKODA-MEET:<userId>:<signature>`, HMAC with JWT_SECRET)
- [ ] Mission shows instruction and talking points, then opens the camera scanner and scans the other person's QR
- [ ] Server verifies signature and that the scanned user has the required role (`withRole`), then completes the mission and logs `meeting_verified`
- [ ] Fallback without camera: the other person shows a 6-digit code (valid 2 minutes), leader types it in
- [ ] Desktop and phone: camera needs HTTPS or localhost, so the code fallback must work on every device
- [ ] Seeded HRBP and mentor users so the demo works alone
- [ ] Pending the mentor answer (PR #2, question 5): the leader may complete the meeting alone; a scan marks it "verified in person", so an absent HRBP blocks nobody (PR #10, idea 4)
- [ ] Libraries pinned (a QR generator and a scanner such as html5-qrcode)

_Note: Test on a real phone before the pitch. If the camera fails on stage, use the code fallback._


### #39 LLM client: Gemini API with timeout and mock fallback
`area:ai` `size:S` `prio:must` · depends on: -

One server-side client for Gemini (paid Pro plan, approved by the organizers) that every AI feature uses (assistant #21, mission builder #41, quiz help #42). The app must work the same without a key, because the judges run it without ours.

Organizer rule (3 Dec): at most **one sentence** of the organizer material per request to Gemini, never whole documents or chunks. Our own team-written text and the user's question are fine.

- [ ] `src/server/llm.ts`: `llmEnabled()` and `generate({ system, prompt, schema? })`. With a zod `schema`, request JSON output and validate it; invalid output counts as a failure
- [ ] Config from `.env`: `LLM_API_KEY` (template name, kept), `LLM_MODEL` (default `gemini-3.8-flash`). Key missing or `changeme` = mock mode
- [ ] Timeout 15 s, one retry on 429/503, then the caller's mock path. Seen on 3 Dec: empty 404s, 503 "high demand" and hanging calls, so the fallback is not optional
- [ ] Confirm the endpoint at the start: `generateContent` (v1 or v1beta) or the newer Interactions API (`POST /v1beta/interactions`), which Google now recommends
- [ ] The key never reaches the browser, logs or git. Log only model, latency, token count and outcome
- [ ] Never send personal data: no user names, user ids, reflections, progress or events
- [ ] Enforce the organizer rule in code: organizer text goes in a separate `excerpt` field, cut to one sentence (max 300 characters) by a tested helper; `generate()` refuses a longer excerpt. Our own text and the user's question are not limited
- [ ] Provider-neutral interface: `generate()` hides Gemini in one adapter, because in production Škoda would plug in its own model (pitch point)
- [ ] Unit tests with a fake `fetch`, no network in tests
- [ ] README: how to set the key, what mock mode does

### #40 Contract: sources, draft status, AI origin, assistant_asked event
`area:platform` `contract` `size:S` `prio:must` · depends on: -

Contract fields for the AI features and for sources (from PR #10; used by #41, #42, #43). One `contract` PR, lead approval.

- [ ] `MissionBase.sources?: string[]`: source ids from `data/processed/knowledge.json` (e.g. `vacation/slide-3`)
- [ ] `MissionBase.status?: 'draft' | 'published'` (missing = published; drafts are never shown to leaders) and `origin?: 'team' | 'ai'`
- [ ] `AppEvent.type` adds `'assistant_asked'` with `payload.missionId`, `payload.questionIndex`
- [ ] types.ts, schemas.ts, KICKOFF section 4 and sample.json updated together; unlock logic skips drafts
- [ ] Tests for the new fields


## M3 Feature complete (23:00)

### #18 Admin UI: add, replace, move, hide missions; reorder levels
`area:admin` `size:L` `prio:must` · depends on: #16, #8

Slide 5: 'Admin view to add, replace or move content'.

- [ ] Table/tree of levels and missions with drag or up/down move
- [ ] Add mission by type with a form generated from the type's config schema
- [ ] Edit text in both languages side by side
- [ ] Live validation, preview button opens the mission in runner
- [ ] Save writes via API; changes visible to a leader immediately

### #19 Personalization: onboarding questions filter the path
`area:platform` `size:M` `prio:should` · depends on: #7, #17

First-time vs experienced leader, and office vs production (team lead: Meister or foreman). Target group is direct supervisors only; team coordinators (Teamsprecher) and project managers are not users.

- [ ] 3 questions at first login: experience, environment, top priority topic
- [ ] Missions are filtered or reordered by `audience` tags
- [ ] Profile editable later, path updates

### #20 Slack ingest pipeline (pipelines/) -> data/processed/knowledge.json
`area:ai` `size:M` `prio:must` · depends on: -

Required by the IT guidelines: raw files unchanged in data/raw, pipeline generates processed data.

- [ ] `make ingest` reads data/raw/*, chunks text, writes knowledge.json with source reference per chunk
- [ ] Never copies raw text into committed files (data/processed is gitignored and regenerated)
- [ ] Idempotent, documented in README
- [ ] Handles empty data/raw gracefully
- [ ] Stable source id and label per chunk (e.g. `vacation/slide-3`, "Vacation, slide 3"); used by #40, #43 and the AI features
- [ ] Reads slide and paragraph text only. Never document metadata (authors, emails, revision parts); drops the brief deck slides with people
- [ ] Chunks are what may be sent to Gemini (#39), so they must hold no personal data

_Note: Look at the actual Slack files first and report format and content to the team._

### #21 AI assistant: chat panel + assistant mission
`area:ai` `size:L` `prio:must` · depends on: #20, #39

The 'AI / digital assistant interaction' format. Must work for judges without our keys.

- [ ] `POST /api/assistant` retrieves top chunks from knowledge.json and answers with citations
- [ ] If `LLM_API_KEY` is set: call Gemini through the client in #39 with the prompt from `config/prompts/assistant.md` and one source sentence; answer in the user's locale (EN/CS); otherwise or on any LLM failure, retrieval-only answer from the best chunks
- [ ] Assistant mission type: task is to ask the assistant something and act on it (e.g. find the right contact)
- [ ] Rate limit and 'no answer' behaviour; never invents policies
- [ ] Sends Gemini only the question and the single best-matching sentence from the organizer material (one-sentence rule, enforced by #39): no whole chunks, no user name, id or history. Answers are labelled "AI answer" with the source
- [ ] The retrieval-only answer may show the full best passage locally, because it never leaves the server
- [ ] Also used by the quiz help button (#42)

### #22 Event log + synthetic cohort seed
`area:analytics` `size:M` `prio:must` · depends on: #8

Data basis for both dashboards (HR #35, management #36). Slide 2: 'Measurable: completion, time and leader feedback'.

- [ ] Events: login, mission_started/completed, level_passed/failed, meeting_verified, rating (thumbs + optional comment)
- [ ] `POST /api/events`, stored in data/runtime
- [ ] `make setup` seeds a synthetic cohort of about 40 leaders over 3 units and 8 weeks, so dashboards are never empty
- [ ] Seed is deterministic (fixed random seed) and uses invented names only

### #23 Second journey: 'Production leader' (Meister/foreman)
`area:content` `size:M` `prio:should` · depends on: #16, #15

Proves 'Option to create another journey later' and our shopfloor differentiator.

- [ ] Pure JSON plus a few missions, no code changes
- [ ] Uses the shop scenario chapters
- [ ] Journey selector at login

### #24 Mobile/responsive and accessibility pass
`area:platform` `size:M` `prio:should` · depends on: #7

Slide 5: PC/Mobile.

- [ ] Tested at 375 px and desktop
- [ ] Keyboard navigation and visible focus
- [ ] Contrast check

### #25 Mock assets for video and podcast
`area:missions` `size:S` `prio:could` · depends on: -

Short placeholder media so the demo does not show empty players.

- [ ] One short video, one audio file, in `public/media`, no real people or Škoda material
- [ ] Licensed or self-made, noted in README

### #31 Daily sprint home: today's session, daily goal, streak
`area:platform` `size:M` `prio:should` · depends on: #7, #9

Short sprints like Duolingo: 'Today: 3 tasks, about 8 min'.

- [ ] Home shows next tasks, daily goal ring (5 or 10 min), streak
- [ ] One tap continues with the next task
- [ ] Session end shows XP summary and a small celebration
- [ ] Uses Progress.dailyGoalMinutes and todayMinutes

### #34 Mini-game mission type (match and sort)
`area:missions` `size:M` `prio:should` · depends on: #3

Short game tasks between lessons: match contacts to roles, tools to purposes (variant `match`), or sort priorities (variant `sort`).

- [ ] Config per contract (`minigame`): items, targets, passScore
- [ ] Drag and drop on desktop, tap-to-place on mobile
- [ ] Immediate right/wrong feedback, score returned to runner
- [ ] Two example games in the seed journey (e.g. 'Who do I call?' and 'Sort your first week')

### #35 HR dashboard
`area:analytics` `size:L` `prio:must` · depends on: #22, #32

For the HR role: where are my new leaders, who is stuck, which content works.

- [ ] Cohort overview: completion per level, last active, pending meetings, level-test results
- [ ] List of leaders who are stuck (no progress for N days) with a 'send reminder' button (mock, logs an event)
- [ ] Content quality: lowest-rated and most skipped missions, longest time per mission
- [ ] Most asked quiz questions from `assistant_asked` events (#42): unclear rules point to content or process problems
- [ ] Filter by unit and journey
- [ ] Individual leader detail view (HR only)

### #36 Management dashboard (aggregated, privacy-safe)
`area:analytics` `size:M` `prio:must` · depends on: #22, #32

For managers: is onboarding working, without exposing individuals. Jury includes IT security and GDPR, so this matters.

- [ ] Only aggregates per unit; no names
- [ ] Units with fewer than 5 leaders are hidden or merged (k-anonymity), with a visible note
- [ ] KPIs: onboarding completion rate, median days to finish level 1, 7-day active share, meeting completion (HRBP, mentor), level-test pass rate, average rating
- [ ] Topic gaps: topics with the lowest quiz scores
- [ ] Trend over the 8 seeded weeks

_Note: Explain the privacy design in one sentence in the pitch._

### #41 AI mission builder: HR drafts missions from a source unit (Gemini, EN + CS)
`area:ai` `area:admin` `size:L` `prio:should` · depends on: #39, #40, #16, #18, #20

HR picks **one key sentence** from a unit of the organizer material (or types a fact in their own words), and Gemini builds a mission around it in EN and CS. Whole units are never sent (organizer rule: one sentence per request). HR edits and publishes. Nothing goes live without HR. Answers the "easy content updates" part of the brief (PR #10, idea 2).

- [ ] Admin view: pick a source unit, then one sentence from it (list built locally from knowledge.json), pick a type (article, quiz, action, minigame), click "Draft with AI"
- [ ] `POST /api/admin/drafts` (admin, hr): `{ sourceId, sentenceIndex | fact, type } -> Mission` with `status: 'draft'`, `origin: 'ai'`, `sources` set, validated with `MissionSchema` (max 5 minutes)
- [ ] Prompt in `config/prompts/mission-builder.md`: facts only from the given sentence, no invented rules, our own words (no copied sentences), CS draft marked "needs a native check"
- [ ] HR edits EN and CS side by side (#18 form), then publishes
- [ ] Mock mode without a key: draft built from sentences of the source, clearly labelled
- [ ] Optional: "Translate EN to CS" button for team-written missions, same review rule

### #42 Quiz: 'Not sure? Ask the assistant' button
`area:ai` `size:S` `prio:should` · depends on: #11, #21, #40

Each quiz question gets an optional "Not sure? Ask the assistant" button (PR #10, idea 3). It gives the assistant a reason to exist inside the journey, and HR sees which rules are unclear.

- [ ] Button opens the assistant panel with the question text as context, never the answer options or the correct answer
- [ ] Answer comes from #21 with a source (Gemini gets the question plus one source sentence). Works in mock mode
- [ ] No XP penalty, never mandatory
- [ ] Logs `assistant_asked` (no free text from the leader in the event)
- [ ] HR dashboard (#35) can list the most asked questions

### #43 Show sources under mission content
`area:missions` `size:S` `prio:should` · depends on: #20, #40

Every mission shows where its facts come from (PR #10, idea 1). Our answer to the data-accuracy question: the IT juror can trace any fact.

- [ ] Renderers show "Source: <unit>, slide N" under the content when `mission.sources` is set (one shared component)
- [ ] Source labels come from `knowledge.json`; nothing raw in committed files
- [ ] Missions in the seed journeys (#17, #23) carry source ids where they use organizer material
- [ ] AI answers and AI drafts show the same source labels


## M4 Polish & submit (Fri 08:00 freeze)

### #26 README final + clean-clone test
`area:docs` `size:S` `prio:must` · depends on: all must

Slide 7: 'clone your repo into an empty folder and run it following only the README'.

- [ ] Done by a team member who did not write the README
- [ ] Test logins, prerequisites, known limitations listed
- [ ] `.env.example` complete

### #27 Smoke test: Safari + mobile + offline + demo route
`area:platform` `size:S` `prio:must` · depends on: -

No surprises on stage.

- [ ] Chrome, Safari and one phone
- [ ] Demo route written in docs/DEMO.md with expected screen per step
- [ ] Fallback: screen recording of the full route stored outside the repo

### #28 Pitch: 3-minute script + slides mapped to the 5 criteria
`area:docs` `size:M` `prio:must` · depends on: -

Presentations 11:00-12:30 on Fri.

- [ ] Problem, solution, live demo, impact in 3 minutes
- [ ] One slide per criterion with the proof point
- [ ] Roles: who speaks, who clicks
- [ ] Rehearsed twice with timer

### #29 Freeze 08:00, tag, repo visibility and collaborators
`area:platform` `size:S` `prio:must` · depends on: -

Submission Fri 10:30, last commit before counts.

- [ ] Feature freeze at 08:00, only fixes after
- [ ] Tag `submission`
- [ ] Repo public or organizers added (GitHub names from Slack)
- [ ] Last commit verified before 10:30
