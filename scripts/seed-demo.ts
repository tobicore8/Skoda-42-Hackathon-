// Seeds the demo leader's progress in 'First 90 days': levels 1 and 2 passed and level 3 done up to the
// Boot & Wasser scenario, plus First tough feedback. The profile is first-time / production.
// Replaces only that one entry, so the other test users keep their progress. Run by `make setup` (npm run seed).
import { buildDemoProgress } from '../src/server/demoProgress';
import { JOURNEYS_DIR, PROGRESS_FILE, readJourney, writeProgress } from '../src/server/storage';

const journey = readJourney(JOURNEYS_DIR, 'first-90-days');
if (!journey) {
  console.log('Journey first-90-days not found, demo progress not seeded.');
  process.exit(0);
}
const progress = buildDemoProgress(journey, 'user-demo', { experience: 'first', environment: 'production' }, 'scenario-conflict-shift', {
  alsoComplete: 'scenario-feedback-coach',
});
writeProgress(PROGRESS_FILE, progress);
console.log(`Seeded demo progress: ${Object.keys(progress.completed).length} missions done, ${progress.xp} XP, next: the Boot & Wasser scenario.`);
