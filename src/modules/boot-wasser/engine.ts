// Pure, deterministic game engine (system from docs/leadership_init_v2.md).
// No React, no network, no randomness.
import type { Arrival, Chapter, ChapterDef, DelayedSpec, Effects, GameState, Metrics, Option, Scenario } from "./types";
import { METRIC_KEYS } from "./types";

export const MIN_VALUE = 0;
export const MAX_VALUE = 10;
export const START_VALUE = 5;
/** Energy per scenario in a chapter (floating scenarios included). */
export const ENERGY_PER_SCENARIO = 2;

export function clamp(n: number): number {
  return Math.min(MAX_VALUE, Math.max(MIN_VALUE, n));
}

/** The boat capsizes when Team, Standing or Result reaches 0. */
export function isCapsized(m: Metrics): boolean {
  return METRIC_KEYS.some((k) => m[k] <= MIN_VALUE);
}

export function applyEffects(m: Metrics, effects: Effects): Metrics {
  const next = { ...m };
  for (const k of METRIC_KEYS) {
    const d = effects[k];
    if (d !== undefined) next[k] = clamp(next[k] + d);
  }
  return next;
}

/** Builds a playable chapter: main scenarios, then the floating ones; Energy = 2 × scenarios. */
export function buildChapter(def: ChapterDef, byId: Record<string, Scenario>): Chapter {
  const ids = [...def.scenarios, ...def.floating];
  const scenarios = ids.map((id) => {
    const sc = byId[id];
    if (!sc) throw new Error(`Unknown scenario ${id} in chapter ${def.id}`);
    return sc;
  });
  return { id: def.id, environment: def.environment, level: def.level, scenarios, energy: ENERGY_PER_SCENARIO * ids.length };
}

export function currentScenario(state: GameState, chapter: Chapter): Scenario | undefined {
  return chapter.scenarios[state.index];
}

/** Applies the "on enter" callbacks of the scenario at state.index. */
function enterScenario(state: GameState, chapter: Chapter): { state: GameState; arrivals: Arrival[] } {
  const sc = chapter.scenarios[state.index];
  if (!sc) return { state, arrivals: [] };
  let metrics = state.metrics;
  const arrivals: Arrival[] = [];
  for (const cb of sc.callbacks) {
    if (cb.enter && state.flags.includes(cb.flag)) {
      metrics = applyEffects(metrics, cb.enter);
      arrivals.push({ kind: "enter", effects: cb.enter, text: cb.note, scenarioId: sc.id });
    }
  }
  return {
    state: { ...state, metrics, arrivals: [...state.arrivals, ...arrivals], capsized: state.capsized || isCapsized(metrics) },
    arrivals,
  };
}

export function startChapter(chapter: Chapter): { state: GameState; arrivals: Arrival[] } {
  const state: GameState = {
    chapterId: chapter.id,
    index: 0,
    metrics: { team: START_VALUE, standing: START_VALUE, result: START_VALUE },
    energy: chapter.energy,
    flags: [],
    pending: [],
    history: [],
    arrivals: [],
    capsized: false,
    finished: false,
    timeline: [{ team: START_VALUE, standing: START_VALUE, result: START_VALUE }],
  };
  return enterScenario(state, chapter);
}

/**
 * Options the player can afford. If none is affordable (some scenarios have no
 * 0-Energy option), the cheapest ones stay available: "autopilot".
 */
export function availableOptions(state: GameState, sc: Scenario): Option[] {
  const cost = (o: Option) => resolveOption(state, sc, o.id).energy;
  const affordable = sc.options.filter((o) => cost(o) <= state.energy);
  if (affordable.length > 0) return affordable;
  const cheapest = Math.min(...sc.options.map(cost));
  return sc.options.filter((o) => cost(o) === cheapest);
}

export interface ResolvedOption {
  effects: Effects;
  /** Energy cost after callbacks. */
  energy: number;
  /** Delayed effects; `flag` marks one added by a callback. */
  delayed: (DelayedSpec & { flag?: string })[];
  notes: string[];
}

/** The option's effects after callbacks from earlier flags ("set" replaces, "add" adds, "energy" replaces the cost). */
export function resolveOption(state: GameState, sc: Scenario, optionId: string): ResolvedOption {
  const option = sc.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Unknown option ${optionId} in ${sc.id}`);
  const effects: Effects = { ...option.effects };
  let energy = option.energy;
  const delayed: (DelayedSpec & { flag?: string })[] = option.delayed ? [option.delayed] : [];
  const notes: string[] = [];
  for (const cb of sc.callbacks) {
    if (cb.enter || !state.flags.includes(cb.flag)) continue;
    const applies = cb.options === "all" || (cb.options ?? []).includes(optionId);
    if (!applies) continue;
    if (cb.set) Object.assign(effects, cb.set);
    if (cb.add) {
      for (const k of METRIC_KEYS) {
        const d = cb.add[k];
        if (d !== undefined) effects[k] = (effects[k] ?? 0) + d;
      }
    }
    if (cb.addDelayed) delayed.push({ ...cb.addDelayed, flag: cb.flag });
    if (cb.energy !== undefined) energy = cb.energy;
    notes.push(cb.note);
  }
  return { effects, energy, delayed, notes };
}

export function choose(state: GameState, chapter: Chapter, optionId: string): GameState {
  if (state.capsized || state.finished) throw new Error("Chapter is over");
  if (state.history.length !== state.index) throw new Error("This scenario is already decided");
  const sc = chapter.scenarios[state.index];
  if (!sc) throw new Error(`No scenario at index ${state.index}`);
  const option = availableOptions(state, sc).find((o) => o.id === optionId);
  if (!option) throw new Error(`Option ${optionId} is not available`);

  const { effects, energy, delayed, notes } = resolveOption(state, sc, optionId);
  const metrics = applyEffects(state.metrics, effects);
  const flags = option.flag && !state.flags.includes(option.flag) ? [...state.flags, option.flag] : state.flags;
  return {
    ...state,
    metrics,
    energy: Math.max(0, state.energy - energy),
    flags,
    pending: [
      ...state.pending,
      ...delayed.map((d) => ({ effects: d.effects, when: d.when, scenarioId: sc.id, optionId, ...(d.flag && { flag: d.flag }) })),
    ],
    history: [
      ...state.history,
      { scenarioId: sc.id, optionId, energy, effects, delayed: delayed.map(({ flag: _flag, ...d }) => d), notes },
    ],
    capsized: isCapsized(metrics),
  };
}

/**
 * Moves on after a decision: delayed effects arrive at the start of the next
 * scenario (or at chapter end), then that scenario's "on enter" callbacks apply.
 */
export function advance(state: GameState, chapter: Chapter): { state: GameState; arrivals: Arrival[] } {
  if (state.capsized || state.finished) throw new Error("Chapter is over");
  if (state.history.length !== state.index + 1) throw new Error("Decide before moving on");

  let metrics = state.metrics;
  const arrivals: Arrival[] = state.pending.map((p) => {
    metrics = applyEffects(metrics, p.effects);
    return {
      kind: "delayed",
      effects: p.effects,
      text: p.when,
      scenarioId: p.scenarioId,
      optionId: p.optionId,
      ...(p.flag && { flag: p.flag }),
    };
  });
  const index = state.index + 1;
  const finished = index >= chapter.scenarios.length;
  let next: GameState = {
    ...state,
    index,
    metrics,
    pending: [],
    arrivals: [...state.arrivals, ...arrivals],
    capsized: isCapsized(metrics),
    finished,
  };
  if (!finished && !next.capsized) {
    const entered = enterScenario(next, chapter);
    next = entered.state;
    arrivals.push(...entered.arrivals);
  }
  next = { ...next, timeline: [...next.timeline, next.metrics] };
  return { state: next, arrivals };
}

export function isOver(state: GameState): boolean {
  return state.capsized || state.finished;
}
