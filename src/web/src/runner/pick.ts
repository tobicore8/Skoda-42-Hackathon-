// Chooses the renderer for a mission type. Kept apart from React so it can be unit tested.
import type { ComponentType } from 'react';
import type { Mission, MissionType } from '../../../shared/types';

/** What a renderer reports when the leader finishes the mission. score is 0..1 where it applies. */
export interface RendererResult { score?: number }

export interface RendererProps<T extends MissionType = MissionType> {
  mission: Extract<Mission, { type: T }>;
  onComplete: (result: RendererResult) => void;
  saving?: boolean;
}

export type RendererRegistry = { [T in MissionType]?: ComponentType<RendererProps<T>> };

export type Pick =
  | { kind: 'renderer'; component: ComponentType<RendererProps> }
  | { kind: 'missing' }   // a contract type whose renderer is not built yet
  | { kind: 'unknown' };  // not a contract type, e.g. a journey written for a newer version

// Record<MissionType, true> makes TypeScript complain here when the contract gains a type.
const KNOWN: Record<MissionType, true> = {
  article: true, video: true, podcast: true, quiz: true, scenario: true, reflect: true,
  action: true, discovery: true, assistant: true, minigame: true, meeting: true,
};

export function pickRenderer(registry: RendererRegistry, type: string): Pick {
  if (!Object.hasOwn(KNOWN, type)) return { kind: 'unknown' };
  const component = registry[type as MissionType] as ComponentType<RendererProps> | undefined;
  return component ? { kind: 'renderer', component } : { kind: 'missing' };
}
