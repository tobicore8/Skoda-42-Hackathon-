import { describe, expect, it } from 'vitest';
import sample from '../../../../config/journeys/sample.json';
import { JourneySchema } from '../../../shared/schemas';
import { emptyProgress, journeyState } from '../../../engine/unlock';
import { TOPICS, topicSummary } from './topics';

const journey = JourneySchema.parse(sample);
const progress = emptyProgress('test-leader', journey.id);
const done = { at: '2026-12-03T10:00:00.000Z', seconds: 60 };

describe('topic dashboard', () => {
  it('lists only populated topics in order and includes every mission and test on the path', () => {
    const state = journeyState(journey, progress);
    const summary = topicSummary(journey, state);
    const onPath = state.levels.flatMap((l) => [...l.missions, ...l.test]);
    const summarized = summary.flatMap((t) => t.missions);
    expect(summarized).toHaveLength(onPath.length);
    expect(summarized).toEqual(expect.arrayContaining(onPath));
    const topics = new Set(journey.missions.filter((m) => onPath.some(({ id }) => id === m.id)).map((m) => m.topic));
    expect(summary.map((t) => t.topic)).toEqual(TOPICS.filter((topic) => topics.has(topic)));
    expect(summary.some((t) => t.topic === 'finance')).toBe(false);
  });

  it('counts done missions and points to the first available mission of the topic', () => {
    const first = journey.levels[0].missionIds[0];
    const topic = journey.missions.find((m) => m.id === first)!.topic;
    const state = journeyState(journey, { ...progress, completed: { [first]: done } });
    const entry = topicSummary(journey, state).find((t) => t.topic === topic)!;
    expect(entry.done).toBe(1);
    expect(entry.missions[0]).toEqual({ id: first, status: 'done' });
    const available = entry.missions.find((m) => m.status === 'available');
    expect(entry.next).toBe(available?.id ?? null);
  });

  it('leaves out missions hidden from this leader', () => {
    const edited = structuredClone(journey);
    const first = edited.levels[0].missionIds[0];
    edited.missions.find((m) => m.id === first)!.hidden = true;
    const ids = topicSummary(edited, journeyState(edited, progress)).flatMap((t) => t.missions.map((m) => m.id));
    expect(ids).not.toContain(first);
  });

  it('shows a topic only to leaders who have an assigned mission in it', () => {
    const edited = structuredClone(journey);
    const first = edited.levels[0].missionIds[0];
    const mission = edited.missions.find((m) => m.id === first)!;
    mission.topic = 'finance';
    mission.audience = { environment: ['production'] };
    const office = { ...progress, profile: { experience: 'first', environment: 'office' } } as const;
    const production = { ...progress, profile: { experience: 'first', environment: 'production' } } as const;

    expect(topicSummary(edited, journeyState(edited, office)).some((t) => t.topic === 'finance')).toBe(false);
    expect(topicSummary(edited, journeyState(edited, production)).find((t) => t.topic === 'finance'))
      .toMatchObject({ missions: [{ id: first, status: 'available' }] });
  });
});
