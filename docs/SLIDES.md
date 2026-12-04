# Slide text

Text for the pitch slides (#149), following the timed script in `docs/PERFECT_PITCH.md` (sections 3 and 8). Persona: **Eva**, a new Meister (invented). Big text, colours from [DESIGN.md](../DESIGN.md) only, at most 3 short lines per slide. Q&A answers are in [QA.md](QA.md).

Timing: 0:30 team, 1:00 problem, 3:00 solution (incl. the 2:30 video), 0:30 future. Target 4:50.

## Visible slides

### Slide 1: Team (0:00–0:30, speaker 1)

**New Leader Journey**
- Team names and roles (one line each, filled in by the team)
- Škoda × 42 Prague hackathon, December 2026

Speaker note: one line per person, then "We built a guided journey for new leaders at Škoda."

### Slide 2: Problem (0:30–1:30, speaker 1)

**A hundred links. Twelve people. Monday.**
- Eva was promoted on Friday
- On Monday she leads a shop-floor team

Speaker note: "Eva was promoted on Friday. On Monday she leads twelve people on the shop floor. She gets a hundred links and a lot of people to ask. She searches instead of leading." Then why it matters: a slow start, HR cannot see who is stuck, content gets outdated.

### Slide 3: Solution (1:30–1:45, speaker 2)

**One guided journey instead of searching**
- Real practice: scenarios, real meetings, an AI assistant
- HR configures it without code

Speaker note: say the title and both lines as one sentence, then start the video.

### Slide 4: Demo video (1:45–4:15, recorded voiceover)

**(video embedded, full screen, no text)**

Speaker note: "This is a recording of the running app." Do not talk over the voiceover. If it does not play, open the player; if that fails too, switch to the hidden screenshot slides F1–F8 and read the voiceover lines live.

### Slide 5: What else is inside (4:15–4:30, speaker 2)

**What else is inside**
- Scenario games · assistant with sources · Czech and English · two journeys
- Groups of 5 or more only · privacy in code · 527 tests · one command to start

Speaker note: "Everything you saw runs with one command, in Czech and English, even without our AI key. Privacy is enforced in code."

### Slide 6: Future (4:30–5:00, speaker 1)

**To make it real**
1. An eight-week pilot with one shop-floor team
2. Škoda SSO and your own AI model behind the same interface
3. HR builds the first real journey with the AI builder

Speaker note: say the three steps, then end with "Eva doesn't search, she leads." Stop. Do not add anything.

## Hidden fallback slides (one screenshot per video shot)

Use only if the video does not play. Screenshot plus one caption; speaker 2 reads the voiceover line from `PERFECT_PITCH.md` section 4.

| Slide | Shot | Caption |
|---|---|---|
| F1 | Path | Eva's own path: short missions, XP and a daily streak |
| F2 | QR meeting | A real meeting with her HR partner, confirmed by QR code |
| F3 | HR dashboard | HR sees the meeting, who is stuck, and nudges with one click |
| F4 | Profile switch | One switch: Eva gets the office path |
| F5 | Management view | Groups of five or more only. No names |
| F6 | Draft with AI | One fact in, a mission in English and Czech out. HR publishes |
| F7 | New mission on the path | Eva sees the new mission |
| F8 | Scenario game | Practising real leadership moments |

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
