# Plan additions

Suggestions on top of `docs/KICKOFF.md`. The lead accepted 1 to 3 as issues, 4 is pending a mentor answer, 5 is demo guidance. Decisions are in KICKOFF section 7 and `docs/ISSUES.md`.

Why: a Duolingo path with an AI chat is what many teams will show. These additions make our version stand out on innovation and on data accuracy without new screens for every feature.

## 1. Source ids on every mission

Each mission names the organizer document it comes from (for example `vacation, slide 3`). The app shows the source under the content; the assistant already cites sources.

- Why: "every fact has a source" is our answer to the data accuracy question, and the IT juror can trace any fact.
- Size: S. Contract: `MissionBase.sources?: string[]`, ids from `data/processed/knowledge.json`.
- Status: accepted, #40 (contract) and #43 (UI).

## 2. AI mission builder in the admin view

HR uploads or picks a deck, the AI drafts a mission in EN and CS (summary, 2 or 3 quiz questions, one real-life action), HR edits and publishes. Without `LLM_API_KEY`, a mock builds the draft from sentences of the source.

- Why: "easy content updates" is part of the feasibility criterion. This turns the admin view from a form into a tool HR would use.
- Size: L. Depends on #16, #18, #20. Contract: `MissionBase.status?: 'draft' | 'published'`, `origin?: 'team' | 'ai'`.
- Prompt in `config/prompts/mission-builder.md`. Nothing goes live without HR.
- Status: accepted, #41 (Gemini drafts EN and CS).

## 3. "Not sure? Ask the assistant" in quizzes

Each quiz question has an optional button "Not sure? Ask the assistant". It opens the assistant panel with the question as context (not the answer options). The assistant answers with a source. The leader then answers the question.

- Bonus, never mandatory: no XP penalty for asking. Using it is a learning moment, not a failure.
- For HR: the dashboard lists the questions people asked about most. Those are the rules that are unclear, which points to content or process problems, not to weak leaders.
- Why: connects two features we already plan (quiz #11, assistant #21) and gives the assistant a reason to exist inside the journey.
- Size: S. Contract: `AppEvent.type` adds `'assistant_asked'` with `payload.questionId`.
- Status: accepted, #42, plus a "most asked" list in the HR dashboard (#35).

## 4. Meeting missions do not block progress

A leader can complete a meeting mission themselves; the QR or code scan marks it "verified in person". If the HR business partner is on holiday, nobody is stuck.

- Why: avoids a bottleneck that the HR juror will spot. Pending the mentor answer (see `docs/MENTOR_QUESTIONS.md`, question 5).
- Size: S, inside #33.
- Status: added to #33, pending the mentor answer.

## 5. Focus on 4 polished mission types

Keep all 11 types in the contract, but polish the ones the demo shows: quiz, scenario, media (article, video, podcast) and meeting. The others stay in the sample journey and can be hidden.

- Why: 11 half-built renderers look worse than 4 good ones.
- Status: agreed as demo guidance.

## Pitch moment

At the start, ask the jurors one tricky rule from the sample data. One of them taps "Not sure? Ask the assistant", gets the answer with its source, and answers. Then switch to the HR dashboard: their question shows up in "most asked". It uses only features from the plan and works offline in mock mode.

## Not proposed now

Fact check of AI drafts, a Leader's Playbook tab, a missing-topics list and a "due now" view by month. Good ideas, but each adds a screen. Revisit after M3 if time is left.

## Data note

The team zip in `data/raw/` lacks 3 organizer files (the summer restart deck and script, and the conflict deck). They were sent on Slack. With them, all 8 units are complete.
