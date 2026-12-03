// Seeds a synthetic cohort (about 40 invented leaders, 3 units, 8 weeks) so the dashboards are never empty.
// Replaces only the cohort-* entries, so real test users, progress and events stay.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { buildCohort, COHORT_PREFIX } from '../src/server/cohort';
import { EVENTS_FILE, JOURNEYS_DIR, listJourneys, PROGRESS_FILE, readEvents, USERS_FILE, type StoredUser } from '../src/server/storage';

const journeys = listJourneys(JOURNEYS_DIR);
if (!journeys.length) {
  console.log('No journey found in config/journeys, cohort not seeded.');
  process.exit(0);
}
// Ends at the current hour, so the cohort looks recent whenever setup runs. Same leaders on every journey.
const end = new Date(Math.floor(Date.now() / 3600000) * 3600000);
const cohorts = journeys.map((j) => buildCohort(j, end));
const cohort = {
  users: cohorts[0].users,
  progress: cohorts.flatMap((c) => c.progress),
  events: cohorts.flatMap((c) => c.events).sort((a, b) => a.at.localeCompare(b.at)),
};
const write = (file: string, text: string) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, text);
  renameSync(`${file}.tmp`, file);
};
const isCohort = (userId: string) => userId.startsWith(COHORT_PREFIX);

const users: StoredUser[] = existsSync(USERS_FILE) ? JSON.parse(readFileSync(USERS_FILE, 'utf8')) : [];
write(USERS_FILE, JSON.stringify([...users.filter((u) => !isCohort(u.id)), ...cohort.users], null, 2) + '\n');

const progress: Record<string, unknown> = existsSync(PROGRESS_FILE) ? JSON.parse(readFileSync(PROGRESS_FILE, 'utf8')) : {};
for (const key of Object.keys(progress)) if (isCohort(key.split('/')[0])) delete progress[key];
for (const p of cohort.progress) progress[`${p.userId}/${p.journeyId}`] = p;
write(PROGRESS_FILE, JSON.stringify(progress, null, 2));

const events = [...readEvents(EVENTS_FILE).filter((e) => !isCohort(e.userId)), ...cohort.events];
write(EVENTS_FILE, events.map((e) => JSON.stringify(e)).join('\n') + '\n');

console.log(`Seeded ${cohort.users.length} synthetic leaders, ${cohort.events.length} events (journeys: ${journeys.map((j) => j.id).join(', ')}).`);
