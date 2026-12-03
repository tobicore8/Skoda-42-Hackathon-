# Project context for Claude Code

Read these first. They are the shared plan for the whole team:

@AGENTS.md
@docs/KICKOFF.md
@docs/ISSUES.md

## Working rules

- Work on one GitHub issue at a time, the one assigned to you. Open a PR with `Closes #<n>`.
- The data contract in `src/shared/` is shared by everyone. Change it only in a PR labelled `contract` with lead approval.
- Entry points are the Makefile targets: `make setup`, `make ingest`, `make run`, `make test`, `make build`. Keep them working.
- All UI text goes through i18n (EN and CS). Content fields are `{ en, cs }`.
- For all UI work follow [DESIGN.md](DESIGN.md) strictly. Read it before any UI change; use only its tokens and components, no other colours, radii or fonts.
- Synthetic data only. Never commit anything from `data/raw/` or `data/processed/`.
- Keep README.md accurate when you change setup, run or features.
