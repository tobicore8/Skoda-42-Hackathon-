# Slide text

Text for the pitch slides (#149), following the timed script in `docs/PERFECT_PITCH.md` (sections 3 and 8). Persona: **Eva**, a new Meister (invented). Big text, colours from [DESIGN.md](../DESIGN.md) only, at most 3 short lines per slide. Q&A answers are in [QA.md](QA.md).

Timing: 0:20 team, 0:55 problem, 2:55 solution (incl. the 2:25 video), 0:30 future. Target 4:40.

## Visible slides

### Slide 1: Team (0:00–0:20, speaker 1)

**New Leader Journey**
- Team names and roles (one line each, filled in by the team)
- Škoda × 42 Prague hackathon, December 2026

Speaker note: one 20 s block. Speaker 1 names all five people and their roles, about 4 s each. No separate intros.

### Slide 2: Problem (0:20–1:15, speaker 1)

**A hundred links. Twelve people. Monday.**
- Eva was promoted on Friday
- On Monday she leads a shop-floor team

Speaker note: the full 55 s text is in `PERFECT_PITCH.md` section 3. It starts with: "Friday Eva was a top specialist; Monday she leads twelve people with a hundred links and no map—so we built her first 90 days." Then Eva's Monday, what it costs (slow start, HR cannot see who is stuck, content gets outdated) and "She needs one clear next step."

### Slide 3: Solution (1:15–1:30, speaker 2)

**One guided journey instead of searching**
- Real practice: scenarios, real meetings, an AI assistant
- HR configures it without code

Speaker note: say the title and both lines as one sentence, then start the video.

### Slide 4: Demo video (1:30–3:55, recorded voiceover)

**(video embedded, full screen, no text)**

Speaker note: "This is a recording of the running app." Do not talk over the voiceover. If it does not play, open the player; if that fails too, switch to the hidden screenshot slides F1–F8 (and F4b) and read the voiceover lines live.

### Slide 5: What else is inside (3:55–4:10, speaker 2)

**What else is inside**
- Scenario games · assistant with sources · Czech and English · two journeys
- Groups of 5 or more only · privacy in code · 567 tests · three Make commands to start

Speaker note: "It starts locally in three Make commands, runs in Czech and English, and falls back to sourced local search and plain draft templates without an AI key. Privacy is enforced in code."

### Slide 6: Future (4:10–4:40, speaker 1)

**To make it real**
1. An eight-week pilot with one shop-floor team
2. Škoda SSO and your own AI model behind the same interface
3. HR builds the first real journey with the AI builder

Speaker note: say the three steps, then end with "Five minutes a day, privacy enforced in code, real meetings verified on the floor—so Eva stops searching and starts leading." Stop. Do not add anything.

## Hidden fallback slides (one screenshot per video shot)

Use only if the video does not play. Screenshot plus one caption; speaker 2 reads the voiceover line from `PERFECT_PITCH.md` section 4.

| Slide | Shot | Caption |
|---|---|---|
| F1 | Path | Eva's own path: short missions, XP and a daily streak |
| F2 | QR meeting | A real meeting with her HR partner, confirmed by QR code |
| F3 | HR dashboard | HR sees the meeting, who is stuck, and logs a reminder |
| F4 | Profile switch | One switch: Eva gets the office path |
| F4b | Assistant | Ask a question, get an answer with its source |
| F5 | Management view | Groups of five or more only. No names |
| F6 | Draft with AI | One fact in, a mission in English and Czech out. An admin reviews and publishes |
| F7 | New mission on the path | Eva sees the new mission |
| F8 | Scenario game | Practising real leadership moments (must keep) |

## Hidden slide: Architecture (for Q&A)

**How it fits together**

```
 Browser (React + Vite, EN/CS)
   leader path · HR dashboard · management view · admin editor
        │  /api, signed login token
        ▼
 Express API (TypeScript)
   roles · unlock rules · k ≥ 5 aggregates · QR check
        │                     │
        ▼                     ▼
 JSON files                LLM client (llm.ts)
 config/journeys/            max one source sentence per request
 data/runtime/               no key → search fallback with sources
                             Gemini today, your own model tomorrow
```

Speaker note: three swaps for production: JSON files to a database, demo logins to Škoda SSO, Gemini to your own model. Only one function knows about Gemini.
