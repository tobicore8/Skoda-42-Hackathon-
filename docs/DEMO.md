# Demo route and smoke test

Use this route for the live presentation and for the release smoke test. It uses
synthetic users and local data only. Keep the full screen recording outside this
repository.

## Before the test

1. Start from a clean checkout and follow `README.md`.
2. Run `make setup`, then `make ingest`.
3. Leave `LLM_API_KEY=changeme` for the reliable fallback route.
4. Run `make run` and open `http://localhost:5173`.
5. Clear the app's local storage and `data/runtime/progress.json` only if you
   need a fresh leader journey.
6. Set the browser zoom so the path and its labels are readable from the room.

## Baseline live route (150 seconds)

Use only rows marked **Ready** at the freeze. A feature in an open pull request
is not part of the baseline until it is merged and the route is rechecked.

| Time | Step | Expected screen | Status |
|---|---|---|---|
| 0:00-0:15 | Sign in as `leader` / `changeme`. The app opens **Your first 90 days**; choose **Back**, then open **Sample journey** and answer the 3 onboarding questions. | Login closes. Onboarding questions, then the daily sprint (goal ring, streak) above the gamified path with XP rank. | Ready |
| 0:15-0:35 | Open the first mission, **Welcome to your new role**. Read it and choose **Mark as done**. | Article screen closes. The first node is done, XP increases and the next node unlocks. | Ready |
| 0:35-0:55 | Skip forward to an available **Who do I call?** after finishing earlier required missions. Match every situation and finish. | Mini-game gives immediate feedback, then returns to the path with the node complete. | Ready |
| 0:55-1:20 | Finish **Quick check: team basics**. | Each answer shows an explanation; the result returns a score and closes the quiz. | Ready |
| 1:20-1:40 | Open the assistant, ask "Who can help me plan team vacation?", then show the source. | A retrieval answer and a source label appear. It works with no API key. | Ready |
| 1:40-1:50 | Switch the language to Czech and open the next available screen. | The interface language changes immediately; Czech mission content remains selected. | Ready |
| 1:50-2:00 | Sign out and sign in as `admin` / `changeme`; open **Edit content**. | Admin sees the journey tree, EN/CS fields and save controls. | Ready |
| 2:00-2:20 | Move a mission, open its preview and cancel without saving. | Order changes in the draft and the mission opens in preview. Cancel leaves the journey unchanged. | Ready |
| 2:20-2:30 | Sign back in as `leader` and show the path again. | The leader sees the published journey and the saved progress. | Ready |

Do not use a hidden, draft, scenario, meeting, dashboard or AI drafting step
unless its issue and pull request have been merged. On 3 Dec meeting (#33),
management dashboard (#36), quiz help (#42), sources (#43) and AI drafting (#41)
were merged; add them as rows only after the route is rechecked. The issue links in
`docs/PITCH.md` are the source of truth for that freeze-time decision.

## Browser, device and offline matrix

Run the baseline route in each column and record the date, tester and result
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

1. Continue with the last reliable baseline screen.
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
