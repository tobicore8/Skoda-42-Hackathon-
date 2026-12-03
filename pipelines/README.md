# Data pipeline

`make ingest` runs `pipelines/ingest.ts`. It reads the unchanged source files from `data/raw/` and writes `data/processed/`. Do not edit generated data by hand.

Current state: a stub that writes an empty `data/processed/knowledge.json`. The real pipeline is issue #18. See `docs/DATA_NOTES.md` for what the source files contain and what must never be ingested.
