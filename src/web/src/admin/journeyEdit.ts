// Pure edit operations for the admin UI. Every function returns a new journey and never mutates its input.
import type { Journey, Level, Mission, MissionType } from '../../../shared/types';

/** A mission list of a level: its lessons or its final test. */
export interface Where { level: number; list: 'lessons' | 'test' }

export const MISSION_TYPES: MissionType[] = [
  'article', 'video', 'podcast', 'quiz', 'scenario', 'reflect', 'action', 'discovery', 'assistant', 'minigame', 'meeting',
];

const idsOf = (level: Level, list: Where['list']) => (list === 'lessons' ? level.missionIds : level.finalTest.missionIds);

function withList(journey: Journey, where: Where, ids: string[]): Journey {
  const levels = journey.levels.map((level, i): Level => {
    if (i !== where.level) return level;
    return where.list === 'lessons' ? { ...level, missionIds: ids } : { ...level, finalTest: { ...level.finalTest, missionIds: ids } };
  });
  return { ...journey, levels };
}

export const listOf = (journey: Journey, where: Where): string[] => idsOf(journey.levels[where.level], where.list);

export function locate(journey: Journey, id: string): (Where & { index: number }) | null {
  for (let level = 0; level < journey.levels.length; level++) {
    for (const list of ['lessons', 'test'] as const) {
      const index = idsOf(journey.levels[level], list).indexOf(id);
      if (index >= 0) return { level, list, index };
    }
  }
  return null;
}

/** Moves a mission one step up (-1) or down (+1) inside its list. Does nothing at the ends. */
export function moveWithin(journey: Journey, where: Where, index: number, delta: -1 | 1): Journey {
  const ids = [...listOf(journey, where)];
  const target = index + delta;
  if (target < 0 || target >= ids.length) return journey;
  [ids[index], ids[target]] = [ids[target], ids[index]];
  return withList(journey, where, ids);
}

/** Moves a mission to the end of another list, for example from level 1 lessons to level 2 test. */
export function moveTo(journey: Journey, id: string, to: Where): Journey {
  const from = locate(journey, id);
  if (!from) return journey;
  const removed = withList(journey, from, listOf(journey, from).filter((x) => x !== id));
  return withList(removed, to, [...listOf(removed, to), id]);
}

export function moveLevel(journey: Journey, index: number, delta: -1 | 1): Journey {
  const target = index + delta;
  if (target < 0 || target >= journey.levels.length) return journey;
  const levels = [...journey.levels];
  [levels[index], levels[target]] = [levels[target], levels[index]];
  return { ...journey, levels };
}

export function addMission(journey: Journey, mission: Mission, where: Where): Journey {
  const added = { ...journey, missions: [...journey.missions, mission] };
  return withList(added, where, [...listOf(added, where), mission.id]);
}

/** Removes a mission everywhere: from its list, from the mission list and from other missions' requires. */
export function removeMission(journey: Journey, id: string): Journey {
  const levels = journey.levels.map((l): Level => ({
    ...l,
    missionIds: l.missionIds.filter((x) => x !== id),
    finalTest: { ...l.finalTest, missionIds: l.finalTest.missionIds.filter((x) => x !== id) },
  }));
  const missions = journey.missions.filter((m) => m.id !== id).map((m) => {
    if (!m.requires?.includes(id)) return m;
    const requires = m.requires.filter((r) => r !== id);
    const { requires: _old, ...rest } = m;
    return (requires.length ? { ...rest, requires } : rest) as Mission;
  });
  return { ...journey, levels, missions };
}

export function toggleHidden(journey: Journey, id: string): Journey {
  return { ...journey, missions: journey.missions.map((m) => (m.id === id ? { ...m, hidden: !m.hidden } : m)) };
}

/** Replaces a mission. When the id changed, every reference to it follows. */
export function updateMission(journey: Journey, oldId: string, mission: Mission): Journey {
  const rename = (id: string) => (id === oldId ? mission.id : id);
  return {
    ...journey,
    levels: journey.levels.map((l): Level => ({
      ...l,
      missionIds: l.missionIds.map(rename),
      finalTest: { ...l.finalTest, missionIds: l.finalTest.missionIds.map(rename) },
    })),
    missions: journey.missions.map((m) => {
      if (m.id === oldId) return mission;
      return m.requires?.includes(oldId) ? ({ ...m, requires: m.requires.map(rename) } as Mission) : m;
    }),
  };
}

export function uniqueId(journey: Journey, base: string): string {
  const taken = new Set(journey.missions.map((m) => m.id));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const l = (en: string, cs = en) => ({ en, cs });

/** A valid starting point for each mission type. The admin edits it from there. */
export function templateFor(type: MissionType, id: string): Mission {
  const base = { id, topic: 'leadership' as const, title: l('New mission', 'Nová mise'), summary: l('Short description', 'Krátký popis'), xp: 10, estMinutes: 3 };
  switch (type) {
    case 'article': return { ...base, type, config: { body: l('Write the text here.', 'Sem napište text.') } };
    case 'video': return { ...base, type, config: { src: '/media/sample-video.mp4' } };
    case 'podcast': return { ...base, type, config: { src: '/media/sample-podcast.mp3' } };
    case 'quiz': return { ...base, type, config: { questions: [{ q: l('Question', 'Otázka'), options: [l('Answer A', 'Odpověď A'), l('Answer B', 'Odpověď B')], correct: 0, explain: l('Why', 'Proč') }] } };
    case 'scenario': return { ...base, type, config: { packId: 'boot-wasser', role: 'meister', chapterId: 'chapter-1' } };
    case 'reflect': return { ...base, type, config: { prompt: l('What did you learn?', 'Co jste se naučili?'), minChars: 80 } };
    case 'action': return { ...base, type, estMinutes: 30, config: { instruction: l('What to do', 'Co udělat'), proof: 'checkbox' } };
    case 'discovery': return { ...base, type, config: { question: l('Where do you find it?', 'Kde to najdete?'), hint: l('Hint', 'Nápověda'), accepted: ['answer'] } };
    case 'assistant': return { ...base, type, config: { task: l('Ask the assistant', 'Zeptejte se asistenta'), starterPrompts: [] } };
    case 'minigame': return { ...base, type, config: { variant: 'sort', prompt: l('Sort the items', 'Seřaďte položky'), passScore: 0.7, items: [{ id: 'item-1', label: l('First', 'První') }, { id: 'item-2', label: l('Second', 'Druhá') }] } };
    case 'meeting': return { ...base, type, estMinutes: 30, config: { withRole: 'hrbp', instruction: l('Meet this person', 'Setkejte se s touto osobou'), talkingPoints: [], verify: 'qr' } };
  }
}
