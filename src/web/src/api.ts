import type { CompletionResult } from '../../engine/progress';
import type { LevelTestResult } from '../../engine/levelTest';
import type { AssistantAnswer, AssistantQuestion } from '../../server/assistant';
import type { MissingTopic } from '../../server/missingTopics';
import type { JourneyState } from '../../engine/unlock';
import type { Management } from '../../server/management';
import type { AppEvent, Journey, Mission, Progress, User } from '../../shared/types';

const TOKEN_KEY = 'nlj.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json() as Promise<T>;
}

export interface SessionUser extends User {
  canUnlockAll?: boolean;
  unlockAll?: boolean;
}

export async function login(username: string, password: string): Promise<SessionUser> {
  const { token, user } = await request<{ token: string; user: SessionUser }>('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  localStorage.setItem(TOKEN_KEY, token);
  return user;
}

export const fetchMe = () => request<SessionUser>('/api/me');
export const setDevUnlockAll = (enabled: boolean) =>
  request<{ unlockAll: boolean }>('/api/dev/unlock-all', { method: 'PUT', body: JSON.stringify({ enabled }) });
export const fetchJourneys = () => request<Pick<Journey, 'id' | 'title' | 'audience'>[]>('/api/journeys');

export const fetchJourney = (id: string) => request<Journey>(`/api/journeys/${encodeURIComponent(id)}`);
export const fetchProgress = (journeyId: string) =>
  request<{ progress: Progress; state: JourneyState }>(`/api/progress/${encodeURIComponent(journeyId)}`);
export const completeMission = (body: { journeyId: string; missionId: string } & CompletionResult) =>
  request<{ progress: Progress; state: JourneyState; levelResult?: LevelTestResult }>('/api/progress/complete', { method: 'POST', body: JSON.stringify(body) });

export const fetchNote = (journeyId: string, missionId: string) =>
  request<{ text: string }>(`/api/notes/${encodeURIComponent(journeyId)}/${encodeURIComponent(missionId)}`);
export const saveNote = (journeyId: string, missionId: string, text: string) =>
  request<{ ok: true }>(`/api/notes/${encodeURIComponent(journeyId)}/${encodeURIComponent(missionId)}`, { method: 'PUT', body: JSON.stringify({ text }) });

export const saveJourney = (journey: Journey) =>
  request<Journey>(`/api/journeys/${encodeURIComponent(journey.id)}`, { method: 'PUT', body: JSON.stringify(journey) });
export const createJourney = (journey: Journey) =>
  request<Journey>('/api/journeys', { method: 'POST', body: JSON.stringify(journey) });

export interface DraftSource { id: string; label: string; sentences: string[] }
export const fetchSources = () => request<DraftSource[]>('/api/admin/sources');
export const draftMission = (body: { sourceId?: string; type: 'article' | 'quiz' | 'action'; sentenceIndex?: number; fact?: string }) =>
  request<Mission>('/api/admin/drafts', { method: 'POST', body: JSON.stringify(body) });

export const fetchManagement = () => request<Management>('/api/dashboard/management');

export interface MeetingToken { qr: string; code: string; expiresAt: string }
export const fetchMeetingToken = () => request<MeetingToken>('/api/meeting/token');
export const verifyMeeting = (body: { journeyId: string; missionId: string } & ({ scanned: string } | { code: string })) =>
  request<{ ok: true; with: string }>('/api/meeting/verify', { method: 'POST', body: JSON.stringify(body) });


export const askAssistant = (body: AssistantQuestion) =>
  request<AssistantAnswer>('/api/assistant', { method: 'POST', body: JSON.stringify(body) });
export type HrOverview = ReturnType<typeof import('../../server/hrDashboard').hrOverview>;
export type LeaderDetail = ReturnType<typeof import('../../server/hrDashboard').leaderDetail>;
export const fetchHrOverview = (journeyId: string, unit: string) =>
  request<HrOverview>(`/api/hr/overview?${new URLSearchParams({ journeyId, unit })}`);
export const fetchLeaderDetail = (journeyId: string, id: string) =>
  request<LeaderDetail>(`/api/hr/leaders/${encodeURIComponent(id)}?${new URLSearchParams({ journeyId })}`);
/** HR or admin sets a leader's profile (experience and work environment). */
export const saveLeaderProfile = (userId: string, profile: Progress['profile']) =>
  request<{ profile: Progress['profile'] }>(`/api/hr/leaders/${encodeURIComponent(userId)}/profile`, { method: 'PUT', body: JSON.stringify(profile) });
export const sendReminder = (userId: string) =>
  request<{ ok: true }>('/api/hr/reminders', { method: 'POST', body: JSON.stringify({ userId }) });

export const fetchMissingTopics = () => request<MissingTopic[]>('/api/hr/missing-topics');

export const postEvent = (event: Pick<AppEvent, 'type' | 'missionId' | 'payload'>) =>
  request<{ ok: true }>('/api/events', { method: 'POST', body: JSON.stringify(event) });

/** Source labels by knowledge.json id, e.g. { "vacation/slide-3": "Vacation, slide 3" }. */
export const fetchSourceLabels = () => request<Record<string, string>>('/api/sources');
