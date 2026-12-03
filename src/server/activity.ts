// What counts as activity on the HR and management dashboards (#139): progress in the journey,
// that is a mission or level event of this journey. Logins, other journeys and HR reminders do not count.
import type { AppEvent, Journey } from '../shared/types';

export function isJourneyProgress(journey: Journey): (e: AppEvent) => boolean {
  const missions = new Set(journey.missions.map((m) => m.id));
  const levels = new Set(journey.levels.map((l) => l.id));
  return (e) => e.type !== 'reminder_sent'
    && ((e.missionId !== undefined && missions.has(e.missionId)) || (e.levelId !== undefined && levels.has(e.levelId)));
}
