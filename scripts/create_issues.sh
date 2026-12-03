#!/usr/bin/env bash
# ALREADY RUN on 3 Dec 2026 (issues #3-#36). Do not run again, it would create duplicates.
# Kept as a record. The scaffold issue (#1) was skipped because the work was already on main.
set -u

for l in area:platform area:missions area:scenario area:admin area:content area:ai area:analytics area:docs size:S size:M size:L prio:must prio:should prio:could contract; do gh label create "$l" --force >/dev/null 2>&1; done
gh api repos/{owner}/{repo}/milestones -f title="M1 Skeleton (13:00)" -f due_on="2026-12-03T12:00:00Z" >/dev/null 2>&1 || true
gh api repos/{owner}/{repo}/milestones -f title="M2 Vertical slice (18:00)" -f due_on="2026-12-03T17:00:00Z" >/dev/null 2>&1 || true
gh api repos/{owner}/{repo}/milestones -f title="M3 Feature complete (23:00)" -f due_on="2026-12-03T22:00:00Z" >/dev/null 2>&1 || true
gh api repos/{owner}/{repo}/milestones -f title="M4 Polish & submit (Fri 08:00 freeze)" -f due_on="2026-12-04T07:00:00Z" >/dev/null 2>&1 || true

gh issue create --title "Scaffold on top of the organizer template (extend, do not replace)" --label "area:platform,size:S,prio:must" --milestone "M1 Skeleton (13:00)" --body-file - <<'EOF_BODY'
## Goal
Working skeleton everybody can pull in 20 minutes. Template already has Makefile, README, AGENTS.md, .env.example, folder structure. Read AGENTS.md first.

## Acceptance criteria
- [ ] `make setup`, `make ingest`, `make run`, `make test`, `make build` all work (template Makefile targets currently exit 1)
- [ ] `make run` starts web (5173) and API (3001) with one command
- [ ] `.gitignore` additionally contains `data/runtime/*` (keep `.gitkeep`); no file may be named `db*.json` (ignored by template)
- [ ] `.env.example` keeps `LLM_API_KEY`, `APP_ADMIN_USER`, `APP_ADMIN_PASSWORD` and adds `APP_LEADER_USER`, `APP_LEADER_PASSWORD`, `JWT_SECRET`, `PORT` (dummy values)
- [ ] Lock file committed, dependencies pinned
- [ ] Footer of the login page contains the exact phrase `the rubber duck has approved this message` (required by AGENTS.md)
- [ ] Theme tokens: Emerald Green #0E3A2F, Electric Green #78FAAE in one CSS file
- [ ] Folders: `src/web`, `src/server`, `src/shared`, `src/modules`, `config/journeys`, `config/prompts`, `data/runtime`

**Depends on:** -

> Lead does this FIRST, alone, then everyone pulls.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #1`.
EOF_BODY
gh issue create --title "Freeze the data contract: src/shared/types.ts + zod schemas + sample journey.json" --label "area:platform,size:S,prio:must" --milestone "M1 Skeleton (13:00)" --body-file - <<'EOF_BODY'
## Goal
One shared contract so all areas can work in parallel against mocks. See docs/KICKOFF.md section 'Contract'.

## Acceptance criteria
- [ ] Types for L10n, Mission (discriminated union, 11 types), Level, Journey, Progress, Role, User, AppEvent
- [ ] zod schema validates `config/journeys/sample.json`
- [ ] Contract changes only by PR with lead approval (label `contract`)
- [ ] Sample journey has 1 level, at least 1 mission of each of the 11 types, and a finalTest

**Depends on:** #1

> Blocks nearly everything. Target: 30 minutes.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #3`.
EOF_BODY
gh issue create --title "i18n infrastructure (CS/EN) and language switch" --label "area:platform,size:S,prio:must" --milestone "M1 Skeleton (13:00)" --body-file - <<'EOF_BODY'
## Goal
Czech and English are mandatory (slide 5). All UI strings via keys, all content fields as {en, cs}.

## Acceptance criteria
- [ ] `useT()` hook, `locales/en.json`, `locales/cs.json`
- [ ] Language switch in header, choice persisted
- [ ] Missing key falls back to EN and logs a warning in dev

**Depends on:** #1

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #4`.
EOF_BODY
gh issue create --title "README: fill the template sections + reproducible test logins" --label "area:docs,size:S,prio:must" --milestone "M1 Skeleton (13:00)" --body-file - <<'EOF_BODY'
## Goal
Judges must run it without asking us (golden rule). Keep the template's headings.

## Acceptance criteria
- [ ] Team, Prerequisites, Setup, Run pipeline, Run app (URL + test login), Architecture, Known limitations all filled
- [ ] Test logins come from `.env.example` (`APP_ADMIN_*`, `APP_LEADER_*`) and are created by `make setup`
- [ ] No absolute paths anywhere
- [ ] Mention that Boot & Wasser existed before the event (see #6)

**Depends on:** #1

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #5`.
EOF_BODY
gh issue create --title "Import Boot & Wasser as module src/modules/boot-wasser" --label "area:scenario,size:M,prio:must" --milestone "M1 Skeleton (13:00)" --body-file - <<'EOF_BODY'
## Goal
Bring the existing scenario game in as a self-contained module. State clearly in README that it is an existing base we built before the event (confirm with organizers).

## Acceptance criteria
- [ ] Module builds and its tests run inside the new repo
- [ ] Exposes `<ScenarioPlayer pack role chapter onFinish />` with no router or global state assumptions
- [ ] Own i18n merged into shared locales or kept namespaced
- [ ] Original repo and authors credited in README

**Depends on:** #1

> Ask the organizers whether pre-built material is allowed. Do this in the first break.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #6`.
EOF_BODY
gh issue create --title "Journey path view (levels, locked/unlocked/done, XP bar)" --label "area:platform,size:L,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
The Duolingo-style path. This is the main lever for the criterion 'Gamification & UX'.

## Acceptance criteria
- [ ] Mobile-first vertical path, desktop two-column
- [ ] States: locked, available, in progress, done; unlock animation
- [ ] Shows XP, level, streak
- [ ] Reads journey from API, works against sample.json mock

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #7`.
EOF_BODY
gh issue create --title "Mission runner shell + completion + unlock logic" --label "area:platform,size:M,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Opens a mission by type, records completion, unlocks the next ones.

## Acceptance criteria
- [ ] `<MissionRunner mission onComplete />` picks renderer by `mission.type`
- [ ] `POST /api/progress/complete` stores time spent and score
- [ ] Unlock logic as pure function with unit tests (requires, level gates)
- [ ] Unknown type shows a clear error card, not a crash

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #8`.
EOF_BODY
gh issue create --title "Progress, XP, badges and streak engine (pure functions + tests)" --label "area:platform,size:M,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Game rules separate from the UI so they can be tested and changed.

## Acceptance criteria
- [ ] `applyCompletion(progress, mission, result)` returns new progress
- [ ] XP per mission, level-up thresholds, at least 5 badges (e.g. first mission, first level, all types, 3-day streak, scenario survived)
- [ ] Unit tests for each rule

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #9`.
EOF_BODY
gh issue create --title "Quiz renderer" --label "area:missions,size:S,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Multiple choice with explanation after answer.

## Acceptance criteria
- [ ] Config per contract
- [ ] Immediate feedback + explanation
- [ ] Score returned to runner
- [ ] CS/EN

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #11`.
EOF_BODY
gh issue create --title "Article/text renderer and video/podcast embed renderer" --label "area:missions,size:S,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Reading content and media content.

## Acceptance criteria
- [ ] Markdown body from L10n field
- [ ] Video via `<video>` or embed URL, podcast via `<audio>`, both with transcript toggle
- [ ] Marks done after scroll end or play end, plus manual 'Mark as done'

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #12`.
EOF_BODY
gh issue create --title "Reflect and Real-life action renderers" --label "area:missions,size:S,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Bridges learning and practice (slide 4: 'Meet your HRBP', 'Write your 3 learnings').

## Acceptance criteria
- [ ] Reflect: free text with min length, saved to runtime store, private to user
- [ ] Action: instruction + checkbox or short note as proof, optional due hint
- [ ] Both emit completion

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #13`.
EOF_BODY
gh issue create --title "Discovery task renderer" --label "area:missions,size:S,prio:should" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
'Find the right policy, tool or contact' (slide 4).

## Acceptance criteria
- [ ] Question + hint + internal link (synthetic)
- [ ] Answer check against list of accepted keywords or a pick list
- [ ] Hint costs XP

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #14`.
EOF_BODY
gh issue create --title "Scenario mission adapter" --label "area:scenario,size:M,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Connect a mission of type `scenario` to the Boot & Wasser module.

## Acceptance criteria
- [ ] Config: `{packId, role, chapterId}`
- [ ] Result mapped to XP and score (survived, final metrics)
- [ ] Capsizing does not block the journey: retry allowed, XP reduced
- [ ] Shop and office roles both selectable via config

**Depends on:** #6, #8

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #15`.
EOF_BODY
gh issue create --title "Admin API: auth, GET/PUT journey, validation" --label "area:admin,size:M,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Persistence for the admin view. Files in `config/journeys/*.json` are the source of truth.

## Acceptance criteria
- [ ] Login with the seeded test users, role `admin` required for PUT
- [ ] PUT validates with zod and rejects invalid journeys with readable errors
- [ ] Atomic file write, last version kept as `.bak`
- [ ] Create new journey (`POST /api/journeys`)

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #16`.
EOF_BODY
gh issue create --title "Seed journey 1: 'First 90 days' (synthetic, CS + EN)" --label "area:content,size:L,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Content that shows every mission type on slide 3 topics. Synthetic only, no real Škoda or personal data.

## Acceptance criteria
- [ ] 3 levels, each 4-5 short tasks (2-4 min) plus a final test; every mission type at least once, including one meeting (QR), one minigame and one video
- [ ] Topics: role clarity and expectations, vacation/overtime/appraisal, Škoda Space and ŠkoPilot (generic wording), safety, stakeholders
- [ ] Each mission has `audience` tags for personalization
- [ ] Validates against schema

**Depends on:** #3

> Split by level across two people. Czech by a native speaker if available.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #17`.
EOF_BODY
gh issue create --title "Admin UI: add, replace, move, hide missions; reorder levels" --label "area:admin,size:L,prio:must" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Slide 5: 'Admin view to add, replace or move content'.

## Acceptance criteria
- [ ] Table/tree of levels and missions with drag or up/down move
- [ ] Add mission by type with a form generated from the type's config schema
- [ ] Edit text in both languages side by side
- [ ] Live validation, preview button opens the mission in runner
- [ ] Save writes via API; changes visible to a leader immediately

**Depends on:** #16, #8

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #18`.
EOF_BODY
gh issue create --title "Personalization: onboarding questions filter the path" --label "area:platform,size:M,prio:should" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
First-time vs experienced leader, and office vs production (team lead: Meister or foreman). Target group is direct supervisors only; team coordinators (Teamsprecher) and project managers are not users.

## Acceptance criteria
- [ ] 3 questions at first login: experience, environment, top priority topic
- [ ] Missions are filtered or reordered by `audience` tags
- [ ] Profile editable later, path updates

**Depends on:** #7, #17

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #19`.
EOF_BODY
gh issue create --title "Slack ingest pipeline (pipelines/) -> data/processed/knowledge.json" --label "area:ai,size:M,prio:must" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Required by the IT guidelines: raw files unchanged in data/raw, pipeline generates processed data.

## Acceptance criteria
- [ ] `make ingest` reads data/raw/*, chunks text, writes knowledge.json with source reference per chunk
- [ ] Never copies raw text into committed files (data/processed is gitignored and regenerated)
- [ ] Idempotent, documented in README
- [ ] Handles empty data/raw gracefully

**Depends on:** -

> Look at the actual Slack files first and report format and content to the team.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #20`.
EOF_BODY
gh issue create --title "AI assistant: chat panel + assistant mission" --label "area:ai,size:L,prio:must" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
The 'AI / digital assistant interaction' format. Must work for judges without our keys.

## Acceptance criteria
- [ ] `POST /api/assistant` retrieves top chunks from knowledge.json and answers with citations
- [ ] If `LLM_API_KEY` is set: call the model with prompt from `config/prompts/assistant.md`; otherwise retrieval-only answer from the best chunks
- [ ] Assistant mission type: task is to ask the assistant something and act on it (e.g. find the right contact)
- [ ] Rate limit and 'no answer' behaviour; never invents policies

**Depends on:** #20

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #21`.
EOF_BODY
gh issue create --title "Event log + synthetic cohort seed" --label "area:analytics,size:M,prio:must" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Data basis for both dashboards (HR #35, management #36). Slide 2: 'Measurable: completion, time and leader feedback'.

## Acceptance criteria
- [ ] Events: login, mission_started/completed, level_passed/failed, meeting_verified, rating (thumbs + optional comment)
- [ ] `POST /api/events`, stored in data/runtime
- [ ] `make setup` seeds a synthetic cohort of about 40 leaders over 3 units and 8 weeks, so dashboards are never empty
- [ ] Seed is deterministic (fixed random seed) and uses invented names only

**Depends on:** #8

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #22`.
EOF_BODY
gh issue create --title "Second journey: 'Production leader' (Meister/foreman)" --label "area:content,size:M,prio:should" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Proves 'Option to create another journey later' and our shopfloor differentiator.

## Acceptance criteria
- [ ] Pure JSON plus a few missions, no code changes
- [ ] Uses the shop scenario chapters
- [ ] Journey selector at login

**Depends on:** #16, #15

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #23`.
EOF_BODY
gh issue create --title "Mobile/responsive and accessibility pass" --label "area:platform,size:M,prio:should" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Slide 5: PC/Mobile.

## Acceptance criteria
- [ ] Tested at 375 px and desktop
- [ ] Keyboard navigation and visible focus
- [ ] Contrast check

**Depends on:** #7

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #24`.
EOF_BODY
gh issue create --title "Mock assets for video and podcast" --label "area:missions,size:S,prio:could" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Short placeholder media so the demo does not show empty players.

## Acceptance criteria
- [ ] One short video, one audio file, in `public/media`, no real people or Škoda material
- [ ] Licensed or self-made, noted in README

**Depends on:** -

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #25`.
EOF_BODY
gh issue create --title "README final + clean-clone test" --label "area:docs,size:S,prio:must" --milestone "M4 Polish & submit (Fri 08:00 freeze)" --body-file - <<'EOF_BODY'
## Goal
Slide 7: 'clone your repo into an empty folder and run it following only the README'.

## Acceptance criteria
- [ ] Done by a team member who did not write the README
- [ ] Test logins, prerequisites, known limitations listed
- [ ] `.env.example` complete

**Depends on:** all must

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #26`.
EOF_BODY
gh issue create --title "Smoke test: Safari + mobile + offline + demo route" --label "area:platform,size:S,prio:must" --milestone "M4 Polish & submit (Fri 08:00 freeze)" --body-file - <<'EOF_BODY'
## Goal
No surprises on stage.

## Acceptance criteria
- [ ] Chrome, Safari and one phone
- [ ] Demo route written in docs/DEMO.md with expected screen per step
- [ ] Fallback: screen recording of the full route stored outside the repo

**Depends on:** -

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #27`.
EOF_BODY
gh issue create --title "Pitch: 3-minute script + slides mapped to the 5 criteria" --label "area:docs,size:M,prio:must" --milestone "M4 Polish & submit (Fri 08:00 freeze)" --body-file - <<'EOF_BODY'
## Goal
Presentations 11:00-12:30 on Fri.

## Acceptance criteria
- [ ] Problem, solution, live demo, impact in 3 minutes
- [ ] One slide per criterion with the proof point
- [ ] Roles: who speaks, who clicks
- [ ] Rehearsed twice with timer

**Depends on:** -

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #28`.
EOF_BODY
gh issue create --title "Freeze 08:00, tag, repo visibility and collaborators" --label "area:platform,size:S,prio:must" --milestone "M4 Polish & submit (Fri 08:00 freeze)" --body-file - <<'EOF_BODY'
## Goal
Submission Fri 10:30, last commit before counts.

## Acceptance criteria
- [ ] Feature freeze at 08:00, only fixes after
- [ ] Tag `submission`
- [ ] Repo public or organizers added (GitHub names from Slack)
- [ ] Last commit verified before 10:30

**Depends on:** -

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #29`.
EOF_BODY
gh issue create --title "Level final test: pass/fail, retry and review of weak topics" --label "area:platform,size:M,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Each level ends with a test (Level.finalTest). Duolingo-style: short tasks, then a check.

## Acceptance criteria
- [ ] Level counts as done only when passScore reached
- [ ] onFail=retry restarts the test, onFail=review shows the lessons whose questions were missed first
- [ ] Result stored in Progress.levelResults (score, passed, attempts)
- [ ] Unit tests for scoring and unlock of next level
- [ ] Scenario mission can be part of a finalTest (boss level)

**Depends on:** #8, #11

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #30`.
EOF_BODY
gh issue create --title "Daily sprint home: today's session, daily goal, streak" --label "area:platform,size:M,prio:should" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Short sprints like Duolingo: 'Today: 3 tasks, about 8 min'.

## Acceptance criteria
- [ ] Home shows next tasks, daily goal ring (5 or 10 min), streak
- [ ] One tap continues with the next task
- [ ] Session end shows XP summary and a small celebration
- [ ] Uses Progress.dailyGoalMinutes and todayMinutes

**Depends on:** #7, #9

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #31`.
EOF_BODY
gh issue create --title "Roles and seeded logins: leader, hr, manager, admin" --label "area:platform,size:M,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Four roles with role-based routing. Leaders see the journey, HR and managers see their dashboards, admin edits content.

## Acceptance criteria
- [ ] Roles in the contract (`Role`, `User`)
- [ ] Seeded users from .env.example: APP_LEADER_*, APP_HR_*, APP_MANAGER_*, APP_ADMIN_* (dummy passwords, documented in README)
- [ ] Login redirects by role; API enforces role on every protected route
- [ ] Header shows role and language switch

**Depends on:** #1

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #32`.
EOF_BODY
gh issue create --title "Meeting mission with QR verification" --label "area:missions,size:L,prio:must" --milestone "M2 Vertical slice (18:00)" --body-file - <<'EOF_BODY'
## Goal
Real-life meeting that is proven by scanning the other person's QR code (HRBP, mentor, manager, peer). Slide 4: 'Meet your HR Business Partner'.

## Acceptance criteria
- [ ] Every user has a personal QR on their profile (payload `SKODA-MEET:<userId>:<signature>`, HMAC with JWT_SECRET)
- [ ] Mission shows instruction and talking points, then opens the camera scanner and scans the other person's QR
- [ ] Server verifies signature and that the scanned user has the required role (`withRole`), then completes the mission and logs `meeting_verified`
- [ ] Fallback without camera: the other person shows a 6-digit code (valid 2 minutes), leader types it in
- [ ] Desktop and phone: camera needs HTTPS or localhost, so the code fallback must work on every device
- [ ] Seeded HRBP and mentor users so the demo works alone
- [ ] Libraries pinned (a QR generator and a scanner such as html5-qrcode)

**Depends on:** #8, #32

> Test on a real phone before the pitch. If the camera fails on stage, use the code fallback.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #33`.
EOF_BODY
gh issue create --title "Mini-game mission type (match and sort)" --label "area:missions,size:M,prio:should" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
Short game tasks between lessons: match contacts to roles, tools to purposes (variant `match`), or sort priorities (variant `sort`).

## Acceptance criteria
- [ ] Config per contract (`minigame`): items, targets, passScore
- [ ] Drag and drop on desktop, tap-to-place on mobile
- [ ] Immediate right/wrong feedback, score returned to runner
- [ ] Two example games in the seed journey (e.g. 'Who do I call?' and 'Sort your first week')

**Depends on:** #3

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #34`.
EOF_BODY
gh issue create --title "HR dashboard" --label "area:analytics,size:L,prio:must" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
For the HR role: where are my new leaders, who is stuck, which content works.

## Acceptance criteria
- [ ] Cohort overview: completion per level, last active, pending meetings, level-test results
- [ ] List of leaders who are stuck (no progress for N days) with a 'send reminder' button (mock, logs an event)
- [ ] Content quality: lowest-rated and most skipped missions, longest time per mission
- [ ] Filter by unit and journey
- [ ] Individual leader detail view (HR only)

**Depends on:** #22, #32

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #35`.
EOF_BODY
gh issue create --title "Management dashboard (aggregated, privacy-safe)" --label "area:analytics,size:M,prio:must" --milestone "M3 Feature complete (23:00)" --body-file - <<'EOF_BODY'
## Goal
For managers: is onboarding working, without exposing individuals. Jury includes IT security and GDPR, so this matters.

## Acceptance criteria
- [ ] Only aggregates per unit; no names
- [ ] Units with fewer than 5 leaders are hidden or merged (k-anonymity), with a visible note
- [ ] KPIs: onboarding completion rate, median days to finish level 1, 7-day active share, meeting completion (HRBP, mentor), level-test pass rate, average rating
- [ ] Topic gaps: topics with the lowest quiz scores
- [ ] Trend over the 8 seeded weeks

**Depends on:** #22, #32

> Explain the privacy design in one sentence in the pitch.

Before starting: read `docs/KICKOFF.md`. Do not change `src/shared/types.ts` without lead approval. Open a PR with `Closes #36`.
EOF_BODY
