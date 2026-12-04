# KICKOFF: Škoda hackathon, new leader onboarding platform

Read this before touching code. Also read `AGENTS.md` and `README.md` (template rules).

## 1. What we build

A gamified onboarding platform for new leaders (PC and mobile, Czech and English).

**Target group (sponsors, 3 Dec):** only new direct supervisors, i.e. leaders with direct reports. No project managers, no "leading without authority". On the shop floor the target is the team lead (Meister or foreman). The team coordinator (Teamsprecher) is one level below the team lead and is not a user; they appear in content only as people the leader works with. The existing scenario game "Boot & Wasser" is one mission type inside it, not the whole product.

Pitch in one line: *One guided journey instead of searching, with real practice: scenarios, real actions, and an AI assistant, configurable by HR without code.*

What the brief demands (slides 5 and 8), and where we cover it:

| Requirement | Our answer | Issues |
|---|---|---|
| Levels, missions, challenges, unlock | Journey path, unlock logic | #7, #8, #9 |
| Mixed content types | 11 mission types incl. minigame and meeting | #11-#15, #21, #25, #33, #34 |
| Real-life actions | Action, Reflect and Meeting missions (QR scan of the other person) | #13, #33 |
| AI assistant | Gemini assistant over the organizer material, with sources; works without a key | #20, #21, #39 |
| Easy content updates | AI mission builder: Gemini drafts EN/CS missions from one source sentence, HR reviews and publishes | #41 |
| Data accuracy | Source shown under every mission and every AI answer | #40, #43 |
| Configurable content, admin view, another journey later | JSON journeys, admin UI, second journey | #16, #18, #23 |
| CS and EN | i18n and `{en, cs}` content | #4 |
| Personalization | Experience x environment | #19 |
| Measurable | Events, HR dashboard, management dashboard (aggregated, k-anonymity) | #22, #35, #36 |
| Differentiator | Shop floor team leads (Meister, foreman) and the scenario engine | #6, #15, #23 |

Evaluation (5 criteria, 25 points): Relevance, Innovation, Feasibility and technical quality, Presentation, Gamification and UX. The pitch (#28) maps one proof point to each.

## 2. Hard rules from the organizers (do not break)

Template facts (verified in this repo):
- `Makefile` has `setup`, `ingest`, `run`. They currently exit 1 and must be implemented. Judges start the app with these.
- `.env.example` already has `LLM_API_KEY`, `APP_ADMIN_USER`, `APP_ADMIN_PASSWORD`. Use these names, add new ones there.
- `data/raw/*` and `data/processed/*` are gitignored. `make ingest` regenerates processed data. Runtime data (progress, events) goes to `data/runtime/`, which we add to `.gitignore`.
- Do not name any file `db*.json` (ignored by the template).
- `AGENTS.md` requires the phrase "the rubber duck has approved this message" in one small piece of user-facing copy. We put it in the footer of the login page.
- Optional design resources in README: Emerald Green `#0E3A2F`, Electric Green `#78FAAE`. We use them as theme.

- Repo created from the organizer template. Structure as in the template.
- Slack files go unchanged into `data/raw/` (gitignored). The pipeline writes `data/processed/`.
- `.env` never committed, `.env.example` lists every variable with dummy values.
- Everything in git. No settings clicked only in a UI. Relative paths. Lock file committed.
- Synthetic mock data only. No real Škoda or personal data. No real employee names, ever.
- README: prerequisites, setup, run, URL, **test login**, known limitations.
- Submission **Fri 4.12., 10:30**. The last commit before 10:30 counts. Repo public, or organizers added as collaborators.
- Before submitting: clone into an empty folder and run it using only the README.
- Pre-built material: the organizers confirmed on 3 Dec that it is allowed. Boot & Wasser exists from before the event; the README says so.

## 3. Stack and layout

TypeScript everywhere. React (Vite) frontend, small Express API, JSON files as storage. No database, so nothing to install for judges. Entry points are the Makefile targets (`make setup`, `make ingest`, `make run`, plus `make test` and `make build`), which call npm scripts.

```
src/
  shared/      types.ts, schemas.ts (zod)   <- the contract
  web/         React app (path view, runner, renderers, admin UI)
  server/      Express API, auth, storage
  modules/
    boot-wasser/   existing scenario engine, self-contained
pipelines/     ingest_slack.*  -> data/processed/knowledge.json
config/
  journeys/    *.json  (source of truth, edited by admin UI)
  prompts/     assistant.md, mission-builder.md
data/
  raw/         Slack files, unchanged, gitignored
  processed/   generated, gitignored or regenerated
  runtime/     progress, events, reflections; gitignored
docs/          KICKOFF.md, DEMO.md, ISSUES.md
```

Config content is committed. Runtime data (users' progress) is not.

## 4. Contract (lead writes this in issue #3, everyone codes against it)

```ts
export type L10n = { en: string; cs: string };

export type MissionType =
  | 'article' | 'video' | 'podcast' | 'quiz' | 'scenario'
  | 'reflect' | 'action' | 'discovery' | 'assistant' | 'minigame' | 'meeting';

export type Topic =
  | 'leadership' | 'strategy' | 'transition' | 'finance' | 'culture'
  | 'team' | 'hr' | 'digital' | 'communication' | 'legal-safety';

export interface Audience {
  experience?: ('first' | 'experienced')[];
  environment?: ('office' | 'production')[];
}

interface MissionBase {
  id: string;
  type: MissionType;
  topic: Topic;
  title: L10n;
  summary: L10n;
  xp: number;
  estMinutes: number;
  audience?: Audience;          // missing = for everyone
  requires?: string[];          // mission ids that must be done first
  hidden?: boolean;             // admin can hide without deleting
  sources?: string[];           // knowledge.json source ids, e.g. 'vacation/slide-3'
  status?: 'draft' | 'published'; // missing = published; drafts are never shown to leaders
  origin?: 'team' | 'ai';       // AI drafts need HR review before publishing
}

export type Mission = MissionBase & (
  | { type: 'article';   config: { body: L10n } }                       // markdown
  | { type: 'video';     config: { src: string; transcript?: L10n } }
  | { type: 'podcast';   config: { src: string; transcript?: L10n } }
  | { type: 'quiz';      config: { questions: { q: L10n; options: L10n[]; correct: number; explain: L10n }[] } }
  | { type: 'scenario';  config: { packId: string; role: string; chapterId: string } }
  | { type: 'reflect';   config: { prompt: L10n; minChars: number } }
  | { type: 'action';    config: { instruction: L10n; proof: 'checkbox' | 'note' } }
  | { type: 'discovery'; config: { question: L10n; hint: L10n; accepted: string[]; link?: string } }
  | { type: 'assistant'; config: { task: L10n; starterPrompts: L10n[] } }
  | { type: 'minigame';  config: { variant: 'match' | 'sort'; prompt: L10n; passScore: number;
                                   items: { id: string; label: L10n; target?: string }[];
                                   targets?: { id: string; label: L10n }[] } }
  | { type: 'meeting';   config: { withRole: 'hrbp' | 'mentor' | 'manager' | 'peer'; instruction: L10n;
                                   talkingPoints: L10n[]; verify: 'qr' | 'code' } }
);

export type Role = 'leader' | 'hr' | 'manager' | 'admin';
export interface User { id: string; role: Role; displayName: string; unit?: string }

export interface AppEvent {
  type: 'login' | 'mission_started' | 'mission_completed' | 'level_passed' | 'level_failed'
      | 'meeting_verified' | 'rating' | 'reminder_sent'
      | 'assistant_asked'          // payload: { missionId, questionIndex }, never free text
      | 'assistant_no_answer';     // payload: { topic }, the question normalized (no stop words, max 60 chars)
  userId: string; missionId?: string; levelId?: string; at: string;
  payload?: Record<string, unknown>;
}

export interface Level {
  id: string;
  title: L10n;
  missionIds: string[];          // short tasks in fixed order, each unlocks the next
  finalTest: {                   // test at the end of the level (Duolingo style)
    missionIds: string[];        // quiz questions and/or a scenario mission (boss level)
    passScore: number;           // e.g. 0.7
    onFail: 'retry' | 'review';  // review = show lessons of missed questions first
  };
  requiresLevels?: string[];     // level ids that must be completed
}

export interface Journey {
  id: string;
  title: L10n;
  audience?: Audience;
  levels: Level[];
  missions: Mission[];
}

export interface Completion { at: string; seconds: number; score?: number; rating?: 1 | -1 }
export interface Progress {
  userId: string;
  journeyId: string;
  profile: { experience: 'first' | 'experienced'; environment: 'office' | 'production' };
  completed: Record<string, Completion>;   // by mission id
  xp: number;
  badges: string[];
  streakDays: number;
  dailyGoalMinutes: number;      // 5 or 10
  todayMinutes: number;
  levelResults: Record<string, { score: number; passed: boolean; attempts: number }>;
  bestXp?: Record<string, number>; // best XP paid per mission id, so a repeat after a failed test pays no XP twice
}
```

Rules of the learning design: every mission is at most 5 minutes (`estMinutes <= 5`, enforced by the schema; `meeting` and `action` missions are exempt because the real activity happens outside the app), tasks run in fixed order by default, and every level ends with a final test that must be passed. Short daily sprints, like Duolingo.

Contract change #40 (`contract` PR): `sources`, `status`, `origin` on missions and the event `'assistant_asked'`. The unlock logic treats drafts like hidden missions.

Contract change #79 (`contract` PR): the event `'assistant_no_answer'` with `payload: { topic }`. The server logs it when the assistant finds no answer; HR sees topics that at least 2 different people asked (`GET /api/hr/missing-topics`).

Contract change #124 (`contract` PR): optional `Progress.bestXp`. A failed level test clears completions, so XP credit per mission is kept there; a repeat pays only the gain above it.

Every area works against `config/journeys/sample.json` until real content arrives. Contract changes only by PR with label `contract` and lead approval, because they break everybody else.

API surface (the server person owns it, others mock it until it exists):

```
POST /api/login                       { username, password } -> { token, user }
GET  /api/me                          current user (Bearer token)
GET  /api/journeys                    list
GET  /api/journeys/:id                one journey
POST /api/journeys        (admin)     create
PUT  /api/journeys/:id    (admin)     replace, zod-validated
GET  /api/progress/:journeyId         current user -> { progress, state }  (state = unlock state per level)
POST /api/progress/complete           { journeyId, missionId, seconds, score?, rating? } -> { progress, state }; 409 if locked
POST /api/events                      analytics events
GET  /api/meeting/token               own QR payload and 6-digit code
POST /api/meeting/verify              { missionId, scanned } -> completes the meeting mission
GET  /api/dashboard/hr    (hr)        cohort, stuck leaders, content quality
GET  /api/hr/missing-topics (hr, admin) unanswered assistant topics asked by >= 2 people -> { topic, count, lastAsked }[]
GET  /api/dashboard/management (manager)  aggregates only, k >= 5
POST /api/assistant                   { question, locale, context? } -> { answer, sources[], mode: 'llm' | 'retrieval' }
POST /api/admin/drafts    (admin, hr) { sourceId, sentenceIndex | fact, type } -> Mission (status 'draft', origin 'ai')
```

## 5. Workflow with git issues

1. Lead creates the repo from the template and pushes the scaffold (#1, #3). **Nobody else pushes before that.**
2. Lead runs `bash scripts/create_issues.sh` once (needs `gh auth login`). 34 issues, 4 milestones.
3. Everyone assigns themselves one issue and sets it to "in progress" by commenting. One issue per person at a time.
4. Branch `area/short-name` from `main`. Small PRs, at least one review (quick look is enough), squash merge.
5. `main` always builds. Before merging: `make build && make test`.
6. Do not edit `src/shared/*` outside a `contract` PR. Do not reformat files you do not own.
7. Commit messages: `type(area): what` (e.g. `feat(admin): move mission up/down`).
8. Every 90 minutes a 5-minute sync: what is merged, what is blocked, is the demo route still working.

Milestones (Prague time):

- **M1 13:00** scaffold, contract, i18n, README skeleton, scenario module imported
- **M2 18:00** (before pizza) vertical slice: log in, see path, finish one quiz and one scenario, XP goes up, next level unlocks
- **M3 23:00** feature complete: admin UI, assistant, analytics, personalization, second journey
- **M4 Fri 08:00** freeze. Only fixes. Clean-clone test, pitch rehearsal, tag, collaborators

Cut order if time runs out (cut from the bottom): mock media, accessibility pass, quiz help button, AI mission builder, second journey, personalization, analytics. **Never cut:** path view, unlock logic, admin UI, scenario mission, assistant with retrieval fallback, README with test login.

## 6. Who does what (adjust to headcount)

| People | Split |
|---|---|
| 3 | A: platform, runner, engine (#1, #3, #4, #7-9, #15). B: admin API and UI, content (#16, #17, #18, #23). C: missions, assistant, pipeline, docs (#11-14, #20, #21, #5, #26) |
| 4 | A: platform and runner. B: admin. C: missions and content. D: AI (#20, #21, #39, #41, #42), analytics |
| 5-6 | add: E content and Czech copy, F pitch, README, QA, demo |

Rule of thumb: the lead should not own the most issues. The lead owns contract and merges.

## 7. AI with Gemini

We use Google Gemini through its API for every AI feature, on a paid Pro plan, with the organizers' approval. One server-side, provider-neutral client (#39) serves all of them. In production Škoda would plug in its own model behind the same interface (say this in the pitch).

| Feature | Issue | With key | Without key (judges, outage) |
|---|---|---|---|
| Assistant with sources | #21 | Gemini answers from the question plus the one best source sentence, in EN or CS | Best passage from retrieval, with source |
| Quiz help "Not sure? Ask the assistant" | #42 | Same as assistant, question text as context | Same retrieval fallback |
| AI mission builder | #41 | HR picks one source sentence (or types a fact); Gemini drafts a mission (EN + CS) as JSON, validated with `MissionSchema` | Draft built from that sentence |
| Sources | #43 | Shown under missions and answers | Same |

**Setup.** `LLM_API_KEY` (template name, kept) and `LLM_MODEL` (default `gemini-3.8-flash`) in `.env`. The key is only on the server: never in the browser, logs, screenshots, chat messages or git. Missing key or `changeme` = mock mode, and the app works the same.

**Reliability.** `src/server/llm.ts` (#39) uses the Interactions API (`POST /v1beta/interactions`, `store: false`, so Google keeps no history). `generateContent` gave only empty 404s for this key. `LLM_MODEL` is a list tried in order: on 3 Dec `gemini-3.8-flash` was often busy (503) and `gemini-3.5-flash-lite` answered in about 1 s. 15 s timeout per model, then the caller's fallback. The demo must never depend on a live answer. `npm run llm:check` tests the key.

**What may be sent to Gemini.** On 3 Dec the organizers allowed at most one sentence of the organizer material per request; on 4 Dec they lifted that limit. The assistant now sends the best matching passages (3 at most, capped at 6,000 characters per request in `src/server/llm.ts`), never whole documents. The user's question and our own team-written text (including the mission on screen) are fine. Draft with AI still works from one picked sentence, by design. Never send user names, ids, reflections, progress or events. Retrieval and the knowledge base stay on our server.

**Rules for prompts** (`config/prompts/`): answer only from the given passages and screen text, never invent a policy, say "I don't know, ask your HRBP" when no chunk fits, write in our own words. AI answers and drafts are labelled as AI. Nothing an AI drafts goes live without HR (#41).

Raw organizer text must not end up in committed files, screenshots in the pitch, or the README.

## 8. Prompts for Claude Code

**Lead, first session (scaffold, issues #1 and #3):**

```
Read AGENTS.md, README.md, Makefile, .env.example, .gitignore and docs/KICKOFF.md completely.
Extend the template, do not replace it. Keep the README headings and fill them in.
Do issues #1 and #3 ONLY (see docs/ISSUES.md). No features.
Implement the Makefile targets (setup, ingest stub, run, test, build), the TypeScript scaffold
(src/web React+Vite, src/server Express, src/shared), the contract exactly as in section 4,
zod schemas, config/journeys/sample.json (2 missions of each of the 11 types, EN and CS, plus a
finalTest) and a server stub GET /api/journeys/:id. Test logins from APP_ADMIN_* and APP_LEADER_*
in .env.example, created by make setup. Put the phrase "the rubber duck has approved this message"
in the footer of the login page. Theme colors #0E3A2F and #78FAAE.
Run make build and make test. Small commits, push to main, tell me what teammates run. Then stop.
```

**Everybody else, per issue:**

```
Read docs/KICKOFF.md and GitHub issue #<N>. Implement only that issue.
Rules: do not change src/shared/*; code against config/journeys/sample.json until
the API exists; all UI text via i18n keys with EN and CS; add unit tests for logic;
no real Škoda or personal data; no absolute paths.
Work on branch <area>/<name>. When done, run build and tests and open a PR "Closes #<N>".
```

**Issue creation:** after the scaffold is on main, run `bash scripts/create_issues.sh` once.

**Czech check:** Škoda staff and 42 Prague people are in the room. Ask one Czech speaker to read the CS strings of the demo route before the pitch, not the whole app.

## 9. Demo route (write the real one in docs/DEMO.md at M2)

Draft, 3 minutes:

1. Login as new leader (profile first-time, production, set by HR; no questions). Path appears, personalized.
2. Do a short task, a mini-game ('Who do I call?') and a quiz. XP animation, level test, level unlock.
3. Open the scenario mission (Meister): play three scenarios, show boat metrics and debrief.
4. Meeting mission: scan the HRBP's QR code (second device), mission completes. Say: real meetings become part of the journey.
5. Quiz question the leader is unsure about: tap "Not sure? Ask the assistant" (#42), get a Gemini answer with its source, then answer. (PR #10 pitch idea: let a juror do this.)
6. HR dashboard: who is stuck, which content works. Management dashboard: aggregates only, small units hidden.
7. Admin: pick one source sentence and "Draft with AI" (#41), edit the Czech, publish, and the leader sees it. Move a mission. Another journey is one JSON file.

Record this route on video as soon as it works. That recording is the fallback if Wi-Fi, camera or projector fails.
