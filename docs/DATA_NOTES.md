# Data notes: data/raw/

What the organizer files in `data/raw/` contain, how they are structured, and what must never leave the machine. This file describes the data. It does not copy it. Checked on 3 Dec 2026; updated the same day when three more files arrived (summer restart deck and script, conflict deck).

Rules: `data/raw/` is read-only and gitignored. Never rename, convert or commit anything in it. Do not paste raw text into committed files, screenshots, the README or the pitch.

## 1. Inventory

There is no Slack export JSON and no CSV. The "Slack files" are Office documents and one video.

| File | Type | Size | Lang | Items |
|---|---|---|---|---|
| Hackathon_New leader onboarding_Intro.pptx | Challenge brief deck | 4.0 MB | EN | 13 slides, 92 images |
| Hackathon_New leader onboarding_Intro (1).pptx | Byte-identical duplicate of the above | 4.0 MB | EN | same |
| Onboarding - vacation.pptx | Topic deck | 2.3 MB | EN | 5 slides |
| Onboarding - company-wide holiday.pptx | Topic deck | 2.3 MB | EN | 3 slides |
| Onboarding - new hire.pptx | Topic deck | 2.3 MB | EN | 6 slides |
| Onboarding - WS team manual.pptx | Topic deck | 2.3 MB | EN | 5 slides |
| Onboarding - summer team WS.pptx | Topic deck | 2.3 MB | EN | 2 slides |
| Onboarding - pre-christmas team meeting.pptx | Topic deck | 2.3 MB | EN | 2 slides |
| Onboarding - manager's summer restart.pptx | Topic deck | 2.3 MB | EN | 3 slides |
| Onboarding - problem and conflict resolution in the team.pptx | Topic deck | 2.3 MB | EN | 4 slides |
| Commentary - vacation.docx | Narration script | 58 KB | EN | 5 slide sections, ~370 words |
| Commentary - company-wide holiday.docx | Narration script | 45 KB | EN | 3 sections, ~305 words |
| Commentary - new hire.docx | Narration script | 46 KB | EN | 6 sections, ~345 words |
| Commentary - WS team manual.docx | Narration script | 45 KB | EN | 5 sections, ~315 words |
| Commentary - summer team WS.docx | Narration script | 44 KB | EN | 2 sections, ~315 words |
| Commentary - pre-christmas team meeting.docx | Narration script | 44 KB | EN | 2 sections, ~285 words |
| Commentary - problem and conflict resolution in the team.docx | Narration script | 45 KB | EN | 4 sections, ~345 words |
| Commentary - manager's summer restart.docx | Narration script | 45 KB | EN | 3 sections, ~357 words |
| Onboarding Dovolen EN (3).mp4 | Video | 17.9 MB | EN (per filename) | 1 video, 2:24, 1920x1080, H.264 + AAC |

Language: everything is English. There is no Czech content. Czech characters appear only in names (Škoda, ŠkoPilot) and in file metadata. "Dovolen" in the video name is the Czech word for vacation with the accent lost. All CS copy must be written by the team.

## 2. Structure per format

**Topic decks (8 pptx).** One topic per deck, same corporate template. Slide 1 is a title slide. Each content slide has a footer line, a topic title, a subtitle, then headed bullet groups (for example objective, preparation, follow-up, roles). The conflict deck is laid out differently: problem vs conflict side by side, four numbered steps, then roles and discussion rules. No speaker notes, except two notes in the summer restart deck that hold only slide numbers. The 21 images per deck are template graphics and logos, not content. Text is in `ppt/slides/slideN.xml` as DrawingML text runs.

**Commentary scripts (8 docx).** Narration for a roughly 2-minute video per topic. Shape:
- Title paragraph.
- A 2-row table: target group, duration, word count, slide count. The target group is always new direct supervisors.
- One heading per slide in the form `Slide N: <title> | m:ss–m:ss`, followed by 1–3 prose paragraphs.

These are clean, well-written prose with timestamps. They are the best text source. Each one maps 1:1 to a deck by topic name.

**Brief deck (pptx, plus its duplicate).** The hackathon challenge: problem, the 10 topic areas, the mission formats, requirements, IT rules, evaluation criteria, schedule, people, prizes. Only the IT guideline slides have speaker notes, and those notes are just icon credits.

**Video (mp4).** One video and one audio track. No subtitle track, no chapter markers. The C2PA metadata marks it as AI-generated (an avatar video tool), created 5 Oct 2026. Its length (2:24) and name suggest it is the narrated vacation topic. **Not verified**: no transcription tool is installed.

## 3. Useful content for the platform

| Platform area | What the data has | Source |
|---|---|---|
| HR: vacation | Legal minimum vs collective agreement entitlement, hours-based entitlement, 14-day continuous block, yearly planning cycle and deadline, manager vs employee roles, edge cases (joiners, leavers, shift changes, long absence), where to look up the rules | vacation deck + script + video |
| HR: company-wide holiday | Union-agreed shutdown date, capacity planning deadline, on-call duty, contractors, safe shutdown checklist (5S, handover, out-of-office), return and ramp-up check-in | holiday deck + script |
| HR: recruitment | Why a hire matters, internal vs external sources, the requisition and its required fields, who to consult first, selection pitfalls, references | new hire deck + script |
| Team and culture | Team manual workshop (prep, agenda with timings, follow-up), summer off-site workshop, pre-Christmas recognition meeting | 3 decks + scripts |
| Leadership: conflict | Problem vs conflict, a four-step method (define, find the cause, agree a plan, set the priority), who leads (foreman vs team coordinator), rules for a conflict talk, when to escalate | conflict deck + script |
| Leadership: self-care | Manager's summer restart: a solo day off-site to prevent burnout. Preparation (book a month ahead, deputy, out-of-office, digital detox), a three-part day (reset, role review, development), then three written changes shared with your own manager at the next 1:1, and a repeat in winter | summer restart deck + script |
| Tools and systems named | eAbsence (vacation planning), SAP SuccessFactors (requisitions), ŠKODA Space (working-hours methodology pages), Outlook and Teams. ŠkoPilot is named only in the brief | decks + scripts |
| Rules and contacts named | Labour Code, the collective agreement, the KOVO union, one internal working-hours regulation code, HRBP, Recruitment, one support department code for workshops, the Škoda vocational school | decks + scripts |
| Production context | Foreman, team coordinator, blue-collar planning, shifts, 5S. Useful for the production vs office personalization | vacation, holiday, conflict |

**Quiz material.** Plenty of clear facts with one right answer: entitlement numbers, the continuous-leave rule, planning month and approval deadline, the vacation app, the system for requisitions, who agrees the shutdown date, the capacity planning deadline, workshop timings and group-size rules, follow-up deadlines.

**Scenario material.** Conflict talk between two team members, choosing between a fast hire and the right hire, the first morning after the shutdown, a team member who needs to move a planned vacation, a team member who ignores messages (team manual), a problem that turns into a conflict between two people, and a manager who never takes a break.

**Action and reflect material.** Write your own team manual, list one specific contribution per team member before December, set up out-of-office with a deputy, book a talk with your HRBP before opening a requisition, look up the working-hours regulation, block a restart day a month ahead with a deputy, write down three changes and take them to your next 1:1.

**Gaps.** Nothing on overtime, appraisal, finance and budget, strategy, the first 90 days, safety beyond 5S and clean desk, or ŠkoPilot. There is no contact directory and no FAQ. These topics need synthetic content written by the team. The new hire deck points to an "onboarding new employees" topic that is not in the files.

## 4. Personal and sensitive data

Must never reach git, screenshots, the pitch or the assistant's answers:

- **Brief deck, slides 10–11:** full names and job titles of the organizing team, jury and mentors, plus the first names of the support team, with **portrait photos** of real people. Exclude both slides entirely.
- **File metadata in every pptx and docx:** author and last-editor names with department codes (`docProps/core.xml`). Several decks (including the new summer restart deck) also hold corporate email addresses in `ppt/authors.xml` and in revision-tracking parts (`ppt/changesInfos/`). Never ingest metadata.
- **Classification:** all 10 decks carry an `INTERNAL` classification label in their custom properties. The brief calls the material mock or example content. Still, treat the text as internal: keep the extracts in `data/processed/` only and write committed sample content in our own words. Ask the organizers if unsure.
- **External AI:** the organizers' one-sentence limit (3 Dec) was lifted on 4 Dec. The assistant sends Gemini up to 3 matching passages per request (max 6,000 characters), never whole documents. See KICKOFF section 7.
- **Video:** an AI-generated presenter. Do not use frames in the pitch until someone has watched it.
- Body text contains no emails, phone numbers or personal IDs. The number hits in the scan were document statistics. One example in the team manual deck uses a first name as an illustration. Do not reuse it.
- Real internal identifiers (a regulation code, a department code) appear in body text. They may go into processed data and assistant answers, but not into committed config or the README.
