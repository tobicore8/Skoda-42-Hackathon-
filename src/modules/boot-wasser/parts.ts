// Which part of which chapter a scenario mission plays. Light on purpose: reads only chapters.json,
// so the web app can check a mission without loading the scenario texts.
import chapters from './content/chapters.json';

export const PACK_ID = 'boot-wasser';
export const PART_SIZE = 3;

/** Target group (KICKOFF section 1): direct supervisors only. No project managers, no Teamsprecher, no senior chapters. */
export const ROLES: Record<string, string> = {
  'team-lead': 'office_first',
  meister: 'shop_meister',
};

/** Splits scenario ids into the fewest parts of at most PART_SIZE, as even as possible. */
export function partsOf<T>(ids: T[]): T[][] {
  const count = Math.ceil(ids.length / PART_SIZE);
  const parts: T[][] = [];
  let start = 0;
  for (let i = 0; i < count; i++) {
    const size = Math.ceil((ids.length - start) / (count - i));
    parts.push(ids.slice(start, start + size));
    start += size;
  }
  return parts;
}

/** The chapter and scenario ids of a mission's part, or null for an unknown pack, role or part. */
export function findPart(pack: string, role: string, chapterId: string): { chapterId: string; scenarios: string[] } | null {
  if (pack !== PACK_ID || !Object.hasOwn(ROLES, role)) return null;
  const def = chapters.find((c) => c.id === ROLES[role]);
  const n = Number(chapterId.match(/^chapter-(\d+)$/)?.[1]);
  const part = def && partsOf([...def.scenarios, ...def.floating])[n - 1];
  return def && part ? { chapterId: def.id, scenarios: part } : null;
}
