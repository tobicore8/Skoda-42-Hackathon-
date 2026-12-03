# Data pipeline

`make ingest` runs `pipelines/ingest.ts`. It reads the unchanged organizer files from `data/raw/` and writes `data/processed/knowledge.json`. Do not edit generated data by hand. Running it again gives the same output.

What it does (`pipelines/knowledge.ts`, tested in `knowledge.test.ts` with synthetic files):

- **Units.** `Onboarding - <topic>.pptx` (deck) and `Commentary - <topic>.docx` (narration script) form one unit, e.g. `vacation`.
- **Chunks.** One per content slide (`vacation/slide-3`, "Vacation, slide 3") and one per narration section (`vacation/narration-3`, "Vacation, narration for slide 3"). Slide footers, page numbers, title-only slides and the script's metadata table are dropped.
- **Sentences.** Each chunk lists its sentences (3 words or more). Features that call Gemini pick one of them (one-sentence rule, docs/KICKOFF.md section 7).
- **Skipped on purpose.** The challenge brief deck (not onboarding content, has slides with real people), the video (no transcript), duplicate files (same bytes), and files that cannot be read. The run prints each skipped file and why.
- **Privacy.** Only slide text and document text are unpacked. Document metadata (authors, emails, revision history) and speaker notes are never read. Emails, phone numbers and the example names in `redact.json` are replaced with `[email]`, `[phone]`, `[name]`.

Output shape: `{ version, units: [{ id, title, files }], chunks: [{ id, unit, kind, label, title, text, sentences }], skipped, redactions }`.

See `docs/DATA_NOTES.md` for what the source files contain.
