// Game types (system from docs/leadership_init_v2.md).

export type MetricKey = "team" | "standing" | "result";
export const METRIC_KEYS: readonly MetricKey[] = ["team", "standing", "result"] as const;

export type Metrics = Record<MetricKey, number>;
export type Effects = Partial<Metrics>;

export type Environment = "office" | "shopfloor";
export const ENVIRONMENTS: readonly Environment[] = ["office", "shopfloor"] as const;

export type Level = "no_authority" | "first_line" | "senior";
export const LEVELS: readonly Level[] = ["no_authority", "first_line", "senior"] as const;

export interface DelayedSpec {
  effects: Effects;
  /** When it surfaces, as told to the player, e.g. "Month-end". */
  when: string;
  /** What happened, shown only on the consequence card when the effect arrives. */
  outcome: string;
}

export interface Option {
  id: string;
  label: string;
  description?: string;
  effects: Effects;
  /** Energy cost 0–3. */
  energy: number;
  delayed?: DelayedSpec;
  /** What the player sees right after choosing ("today"). Later events go in delayed.outcome. */
  outcome?: string;
  flag?: string;
}

/** A flag from an earlier scenario changes this one. */
export interface Callback {
  flag: string;
  /** Applied once when the scenario starts. */
  enter?: Effects;
  /** Which options it changes. */
  options?: "all" | string[];
  /** Added to the option's effects. */
  add?: Effects;
  /** Replaces these metrics of the option's effects. */
  set?: Effects;
  /** An extra delayed effect for the option. */
  addDelayed?: DelayedSpec;
  /** Replaces the option's Energy cost. */
  energy?: number;
  /** Shown to the player when the callback applies. */
  note: string;
}

export interface CastMember {
  id: string;
  name: string;
  position: string;
  details?: string;
  /** Words that refer to this person in the texts (for highlighting). */
  aliases?: string[];
}

/** Text overrides for one work environment (e.g. a shopfloor version of an office scenario). Numbers never change. */
export interface ScenarioVariant {
  you?: string;
  situation?: string;
  /** Replaces the whole cast. */
  cast?: CastMember[];
  options?: Record<string, { label?: string; description?: string; outcome?: string; later?: string }>;
}

export interface Scenario {
  id: string;
  number: number;
  title: string;
  competency: string;
  anchors: string[];
  you: string;
  situation: string;
  cast: CastMember[];
  options: Option[];
  callbacks: Callback[];
  debrief: string;
  floating: boolean;
  variants?: Partial<Record<Environment, ScenarioVariant>>;
}

export interface ChapterDef {
  id: string;
  environment: Environment;
  level: Level;
  scenarios: string[];
  floating: string[];
}

/** A chapter ready to play: its scenarios in order and its Energy budget. */
export interface Chapter {
  id: string;
  environment: Environment;
  level: Level;
  scenarios: Scenario[];
  energy: number;
}

export interface PendingEffect {
  effects: Effects;
  when: string;
  scenarioId: string;
  optionId: string;
  /** Set when the delayed effect came from a callback (addDelayed) rather than the option itself. */
  flag?: string;
}

export interface Choice {
  scenarioId: string;
  optionId: string;
  energy: number;
  /** Effects actually applied, after callbacks. */
  effects: Effects;
  delayed: DelayedSpec[];
  /** Notes of callbacks that changed this choice. */
  notes: string[];
}

/** What happened between two scenarios: delayed effects and callbacks on entering. */
export interface Arrival {
  kind: "delayed" | "enter";
  effects: Effects;
  /** "when" label for delayed effects, the callback note for enter effects. */
  text: string;
  scenarioId: string;
  optionId?: string;
  /** For delayed effects added by a callback: the callback's flag. */
  flag?: string;
}

export interface GameState {
  chapterId: string;
  /** Index of the current scenario in the chapter. */
  index: number;
  metrics: Metrics;
  energy: number;
  flags: string[];
  pending: PendingEffect[];
  history: Choice[];
  arrivals: Arrival[];
  capsized: boolean;
  finished: boolean;
  /** Metrics at the start and after each scenario (for the chapter chart). */
  timeline: Metrics[];
}
