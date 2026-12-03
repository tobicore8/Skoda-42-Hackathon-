// The data contract shared by web, server and pipelines.
// Mirrors docs/KICKOFF.md section 4. Change only in a PR labelled `contract` with lead approval.

export type L10n = { en: string; cs: string };

export type MissionType =
  | 'article' | 'video' | 'podcast' | 'quiz' | 'scenario'
  | 'reflect' | 'action' | 'discovery' | 'assistant' | 'minigame' | 'meeting';

export type Topic =
  | 'leadership' | 'strategy' | 'transition' | 'finance' | 'culture'
  | 'team' | 'hr' | 'digital' | 'communication' | 'legal-safety';

export interface Audience {
  experience?: ('first' | 'experienced')[];
  environment?: ('office' | 'production')[];
}

interface MissionBase {
  id: string;
  type: MissionType;
  topic: Topic;
  title: L10n;
  summary: L10n;
  xp: number;
  estMinutes: number;           // <= 5, except 'meeting' and 'action'
  audience?: Audience;          // missing = for everyone
  requires?: string[];          // mission ids that must be done first
  hidden?: boolean;             // admin can hide without deleting
  sources?: string[];           // knowledge.json source ids, e.g. 'vacation/slide-3'
  status?: 'draft' | 'published'; // missing = published; drafts are never shown to leaders
  origin?: 'team' | 'ai';       // AI drafts need HR review before publishing
}

export type Mission = MissionBase & (
  | { type: 'article';   config: { body: L10n } }                       // markdown
  | { type: 'video';     config: { src: string; transcript?: L10n } }
  | { type: 'podcast';   config: { src: string; transcript?: L10n } }
  | { type: 'quiz';      config: { questions: { q: L10n; options: L10n[]; correct: number; explain: L10n }[] } }
  | { type: 'scenario';  config: { packId: string; role: string; chapterId: string } }
  | { type: 'reflect';   config: { prompt: L10n; minChars: number } }
  | { type: 'action';    config: { instruction: L10n; proof: 'checkbox' | 'note' } }
  | { type: 'discovery'; config: { question: L10n; hint: L10n; accepted: string[]; link?: string } }
  | { type: 'assistant'; config: { task: L10n; starterPrompts: L10n[] } }
  | { type: 'minigame';  config: { variant: 'match' | 'sort'; prompt: L10n; passScore: number;
                                   items: { id: string; label: L10n; target?: string }[];
                                   targets?: { id: string; label: L10n }[] } }
  | { type: 'meeting';   config: { withRole: 'hrbp' | 'mentor' | 'manager' | 'peer'; instruction: L10n;
                                   talkingPoints: L10n[]; verify: 'qr' | 'code' } }
);

export type Role = 'leader' | 'hr' | 'manager' | 'admin';
export interface User { id: string; role: Role; displayName: string; unit?: string }

export interface AppEvent {
  type: 'login' | 'mission_started' | 'mission_completed' | 'level_passed' | 'level_failed'
      | 'meeting_verified' | 'rating' | 'reminder_sent'
      | 'assistant_asked'          // payload: { missionId, questionIndex }, never free text
      | 'assistant_no_answer';     // payload: { topic }, the question normalized (no stop words, max 60 chars)
  userId: string; missionId?: string; levelId?: string; at: string;
  payload?: Record<string, unknown>;
}

export interface Level {
  id: string;
  title: L10n;
  missionIds: string[];          // short tasks in fixed order, each unlocks the next
  finalTest: {                   // test at the end of the level (Duolingo style)
    missionIds: string[];        // quiz questions and/or a scenario mission (boss level)
    passScore: number;           // e.g. 0.7
    onFail: 'retry' | 'review';  // review = show lessons of missed questions first
  };
  requiresLevels?: string[];     // level ids that must be completed
}

export interface Journey {
  id: string;
  title: L10n;
  audience?: Audience;
  levels: Level[];
  missions: Mission[];
}

export interface Completion { at: string; seconds: number; score?: number; rating?: 1 | -1 }
export interface Progress {
  userId: string;
  journeyId: string;
  profile: { experience: 'first' | 'experienced'; environment: 'office' | 'production' };
  completed: Record<string, Completion>;   // by mission id
  xp: number;
  badges: string[];
  streakDays: number;
  dailyGoalMinutes: number;      // 5 or 10
  todayMinutes: number;
  levelResults: Record<string, { score: number; passed: boolean; attempts: number }>;
  bestXp?: Record<string, number>; // best XP paid per mission id; kept when a failed test clears completions (#124)
}
