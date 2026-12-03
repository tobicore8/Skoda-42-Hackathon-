import { describe, expect, it } from 'vitest';
import sample from '../../../../config/journeys/sample.json';
import { JourneySchema } from '../../../shared/schemas';
import { emptyProgress, journeyState } from '../../../engine/unlock';
import { TOPICS, topicSummary } from './topics';

const journey = JourneySchema.parse(sample);
const progress = emptyProgress('test-leader', journey.id);
const done = { at: '2026-12-03T10:00:00.000Z', seconds: 60 };

describe('topic dashboard', () => {
  it('lists all ten topics of the brief, each once', () => {
    expect(TOPICS).toHaveLength(10);
    expect(new Set(TOPICS).size).toBe(10);
    const summary = topicSummary(journey, journeyState(journey, progress));
    expect(summary.map((t) => t.topic)).toEqual(TOPICS);
  });

  it('counts the missions on the leader path per topic, tests included, and marks topics without missions', () => {
    const state = journeyState(journey, progress);
    const summary = topicSummary(journey, state);
    const onPath = state.levels.flatMap((l) => [...l.missions, ...l.test]).length;
    expect(summary.reduce((sum, t) => sum + t.missions.length, 0)).toBe(onPath);
    expect(summary.find((t) => t.topic === 'finance')).toMatchObject({ missions: [], done: 0, next: null });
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
});
