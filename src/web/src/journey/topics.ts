// Topic dashboard: the leader's missions grouped by topic.
import type { JourneyState, MissionStatus } from '../../../engine/unlock';
import type { Journey, Topic } from '../../../shared/types';

/** All topics in the order of the brief: left column first, then right. */
export const TOPICS = [
  'leadership', 'transition', 'culture', 'team', 'communication',
  'strategy', 'finance', 'hr', 'digital', 'legal-safety',
] as const satisfies readonly Topic[];

/** Glyph shown in the icon badge of each topic. */
export const TOPIC_GLYPHS: Record<Topic, string> = {
  leadership: '⚑', transition: '➜', culture: '✦', team: '↗', communication: '✉',
  strategy: '◎', finance: '¤', hr: '☑', digital: '⌨', 'legal-safety': '⚖',
};

export interface TopicEntry {
  topic: Topic;
  missions: { id: string; status: MissionStatus }[];
  done: number;
  next: string | null;
}

/** Missions of the leader's path (state already leaves out hidden ones), grouped by topic in path order. */
export function topicSummary(journey: Journey, state: JourneyState): TopicEntry[] {
  const topicOf = new Map(journey.missions.map((m) => [m.id, m.topic]));
  const onPath = state.levels.flatMap((l) => [...l.missions, ...l.test]);
  return TOPICS.flatMap((topic) => {
    const missions = onPath.filter((m) => topicOf.get(m.id) === topic);
    if (missions.length === 0) return [];
    return [{
      topic,
      missions,
      done: missions.filter((m) => m.status === 'done').length,
      next: missions.find((m) => m.status === 'available')?.id ?? null,
    }];
  });
}
