# Boot & Wasser module

Scenario game that existed before the hackathon (repository `tobicore8/Leadership_INIT`, by Tobias with Claude Code). See the main README, section "Boot & Wasser".

| File | From | What |
|---|---|---|
| `types.ts`, `engine.ts`, `scenarios.ts` | original | game rules (Team, Standing, Result, Energy, flags, delayed effects, capsizing), loading and validation of the scenarios |
| `content/` | original | 25 scenarios, chapters, references; Czech texts in `content/scenarios/cs/` |
| `engine.test.ts`, `v21.test.ts`, `i18n.test.ts` | original | its tests, run with `make test` |
| `scenarioData.ts`, `i18n.ts` | adapted | static imports of the JSON files; EN and CS only |
| `parts.ts`, `pack.ts` | new (#15) | which part of which chapter a mission plays, and its score |
| `ScenarioPlayer.tsx`, `Boat.tsx`, `strings.ts`, `scenario.css` | new / adapted | the player used by the scenario mission renderer |

Add a scenario: put `sNN.json` in `content/scenarios/`, its Czech texts in `content/scenarios/cs/`, add both imports to `scenarioData.ts` and the id to a chapter in `content/chapters.json`. `make test` checks that every text is translated.
