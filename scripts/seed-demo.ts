// Seeds the demo leader's progress in 'First 90 days': levels 1 and 2 passed and level 3 done up to the
// Boot & Wasser scenario, plus First tough feedback. The profile is first-time / production.
// With --meeting-next (used by `make demo-reset`) Boot & Wasser is done too and the HR meeting comes next.
// Replaces only that one entry, so the other test users keep their progress. Run by `make setup` (npm run seed).
import { buildDemoProgress } from '../src/server/demoProgress';
import { JOURNEYS_DIR, PROGRESS_FILE, readJourney, writeProgress } from '../src/server/storage';

const journey = readJourney(JOURNEYS_DIR, 'first-90-days');
if (!journey) {
  console.log('Journey first-90-days not found, demo progress not seeded.');
  process.exit(0);
}
const meetingNext = process.argv.includes('--meeting-next');
const stopAt = meetingNext ? 'meeting-hrbp' : 'scenario-conflict-shift';
const progress = buildDemoProgress(journey, 'user-demo', { experience: 'first', environment: 'production' }, stopAt, {
  alsoComplete: 'scenario-feedback-coach',
});
writeProgress(PROGRESS_FILE, progress);
const next = meetingNext ? 'the HR meeting' : 'the Boot & Wasser scenario';
console.log(`Seeded demo progress: ${Object.keys(progress.completed).length} missions done, ${progress.xp} XP, next: ${next}.`);
