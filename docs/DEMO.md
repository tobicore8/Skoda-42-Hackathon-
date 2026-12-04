# Demo route and smoke test

Use this route for the live presentation and for the release smoke test. It uses
synthetic users and local data only. Keep the full screen recording outside this
repository.

## Before the test

1. Start from a clean checkout and follow `README.md`.
2. Run `make setup`, then `make ingest`.
3. Leave `LLM_API_KEY=changeme` for the reliable fallback route.
4. Run `make run` and open `http://localhost:5173`.
5. Reset the demo data before every run or recording take: `make demo-reset`.
   It deletes progress, meetings and events in `data/runtime/`, restores
   `config/journeys/` from git (admin edits are lost), and reseeds the logins,
   the dashboard cohort and the demo leader. After it, `demo` has Boot & Wasser
   done and the **HRBP meeting** next. `make setup` alone leaves Boot & Wasser
   next, as in the table below.
6. Open two browser windows: window A for the leader, window B for HR (or a
   phone for B). Sign in to B as `hr` / `changeme` before you start.
7. Set the browser zoom so the path and its labels are readable from the room.

Logins (all passwords `changeme`, from `.env.example`):

| Login | Where it starts |
|---|---|
| `meister` | Fresh first-time production leader: level 1 of **Your first 90 days**. |
| `leader` | Fresh first-time office leader: the same journey with office missions. |
| `demo` | First-time production leader in **Your first 90 days**. Levels 1 and 2 are passed. **Boot & Wasser** comes next, followed by the HRBP meeting. **First tough feedback** is pre-completed so the Level 3 test opens right after the meeting. Seeded by `make setup`. |
| `hr` | HR dashboard. Its **My QR code** confirms the leader's HR meeting. |
| `manager` | Management dashboard. |
| `admin` | Content editor with **Draft with AI**. |

## Live route (about 3 minutes)

Mark a row **Ready** only after a full click-through on the presentation
laptop. Rows marked **Recheck** were merged on 3 Dec and are covered by tests,
but not yet clicked through.

| Time | Window | Step | Expected screen | Status |
|---|---|---|---|---|
| 0:00 | A | Sign in as `meister`. Say: HR set this leader's profile (first-time, production); nobody fills in a form. | **Your first 90 days** opens with **Today's sprint** (goal ring, streak) above **Your leadership topics**: all ten topics of the brief with progress. Open **Legal and safety**: it lists the shop-floor safety quiz, not the office one (`leader` would see the office one). **Show the whole path** shows the levels. | Recheck |
| 0:20 | A | **Start sprint**. In **Your first 90 days as a new leader** choose **Mark as done**; then play **Who do you call?** (match every situation). | XP goes up after each mission, the next node unlocks, the mini-game gives instant right/wrong feedback. | Recheck |
| 0:45 | A | **Sign out**, sign in as `demo`. Open **Boot & Wasser: trouble in the team**. Play the 3 scenarios: pick an option, read **What happens** and **What research says**, **Continue**. Then **Finish mission**. | Levels 1 and 2 passed, level 3 open. The boat moves with Team, Standing and Result; delayed consequences appear before the next scenario. XP scales with how well the boat did. | Recheck |
| 1:35 | A + B | Open **Meet your HR Business Partner**, choose **Enter their code instead**. In B, tap **My QR code** and read out the 6-digit code; type it in A and **Confirm**. | A shows **Meeting confirmed with Veronika Šindelářová.** and the mission is done. (With a phone camera on HTTPS: **Scan their QR code** instead.) | Recheck |
| 2:00 | A | Start the **Level 3 test**. On one question tap **Not sure? Ask the assistant**, tap the question, read the answer and its **Source**, then answer and finish. | An answer labelled **From the onboarding material** (no key) or **AI answer** (with key), with the source label. After the test: level passed. | Recheck |
| 2:25 | B | Close **My QR code**. Show **Leaders who need a nudge** (press **Send reminder** once), **Most asked quiz questions** and **Missing topics**. Open a leader: **Profile for the path** is where HR sets experience and work environment. | Dashboard of the synthetic cohort; the reminder is logged only. | Recheck |
| 2:40 | B | **Sign out**, sign in as `manager`. | **Onboarding results**: aggregates per unit only, no names; the note explains that small units are merged or left out. | Recheck |
| 2:50 | B | **Sign out**, sign in as `admin`, **Edit content**. In **Draft with AI** pick a source and a key sentence, **Draft with AI**, then **Publish** and **Save**. | A draft mission in EN and CS appears at the chosen place (without a key it is labelled as built without AI). After **Save**: **Saved. Leaders see the change now.** | Recheck |

Notes for the presenter:

- The assistant and **Draft with AI** need `make ingest` with the organizer
  files in `data/raw/`. Without them the assistant answers "I don't know" and
  the source list is empty: skip those rows.
- The 6-digit code changes every minute and is accepted for about 2 minutes.
- Saving in the admin step changes `config/journeys/first-90-days.json`. Do not
  commit that change: `git checkout config/journeys` after the demo.
- Everything works without `LLM_API_KEY`. With a key, answers and drafts come
  from Gemini and say so.

## Browser, device and offline matrix

Run the live route in each column and record the date, tester and result
below. Repeat after a significant UI or browser-storage change.

| Target | Minimum checks | Recorded result |
|---|---|---|
| Desktop Chrome, 1366 x 768 | Login, journey path, article, quiz, mini-game, assistant, admin preview | TODO |
| Desktop Safari, 1280 x 720 | Same checks; verify buttons, inputs, media and local storage | TODO |
| Phone, 375 px portrait | Login, path readability, one mission, assistant panel, keyboard and touch targets | TODO |
| Local offline mode | Load the app before disabling external Wi-Fi. Verify login, local API, path and retrieval fallback at `localhost` still work. | TODO |

For the phone:

- The web app and API must be reachable on the presentation laptop.
- Scan and QR flows require HTTPS except on `localhost`; use the meeting code
  fallback on a phone when HTTPS or camera access is unavailable.
- Rotate once to landscape and check that controls do not overlap.
- Use a real phone, not only browser responsive mode.

Safari is required but cannot be represented by Chromium device emulation.
If Safari is unavailable on the test machine, record the task as blocked rather
than marking it passed.

## Failure recovery

Keep the laptop connected to power and keep the browser on the local URL.
The presentation must not depend on internet access, Gemini or downloaded
video. If an optional feature fails:

1. Continue with the last screen that worked.
2. Do not reload while a mission completion is being saved.
3. For a failed assistant request, explain that the app is using the
   retrieval fallback and show its source.
4. For a camera or remote-phone failure, use the meeting code fallback when that
   feature is part of the frozen route.
5. If the app cannot recover, play the recording.

## Recording fallback

Record the full final route once, after the feature freeze, using 1920 x 1080.
Store it outside the repository on the shared drive and on a second local
device. Verify the file opens with no network connection.

Record:

- login and the journey path;
- one completed mission with the XP change;
- the strongest available mini-game or quiz;
- one assistant answer with a source;
- admin preview in both languages;
- the desktop and 375 px phone layouts.

Write the recording location here only as a shared-drive reference, never as a
machine-specific path or committed media file:

- Recording: TODO
- Backup copy: TODO
- Recorded by / date: TODO

## Final smoke gate

- [ ] `make build` passes.
- [ ] `make test` passes.
- [ ] Desktop Chrome row above is tested and recorded.
- [ ] Desktop Safari row above is tested and recorded.
- [ ] Phone row above is tested and recorded.
- [ ] Offline fallback is tested with external Wi-Fi disabled.
- [ ] Czech speaker checks the visible Czech route strings.
- [ ] Screen recording opens on the presentation laptop without internet.
- [ ] No raw organizer text, real names or generated `data/` files are shown or committed.
