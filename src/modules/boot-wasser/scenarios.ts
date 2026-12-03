// Loads and validates the scenarios, chapters and references, and applies
// per-locale texts. Numbers exist only in the base files (content/scenarios/sNN.json);
// locale files (content/scenarios/i18n/<locale>/sNN.json) contain texts only.
import { z } from "zod";
import chaptersJson from "./content/chapters.json";
import referencesJson from "./content/references.json";
import { buildChapter } from "./engine";
import type { Locale } from "./i18n";
import { BASE, TEXTS } from "./scenarioData";
import type { CastMember, Chapter, ChapterDef, Environment, Level, Scenario, ScenarioVariant } from "./types";

const effects = z
  .object({ team: z.number().int(), standing: z.number().int(), result: z.number().int() })
  .partial()
  .strict();
const delayed = z.object({ effects, when: z.string(), outcome: z.string().min(1) }).strict();

const castSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    position: z.string(),
    details: z.string().optional(),
    aliases: z.array(z.string()).optional(),
  })
  .strict();

const optionTextOverride = z
  .object({ label: z.string(), description: z.string(), outcome: z.string(), later: z.string() })
  .partial()
  .strict();

const variantSchema = z
  .object({
    you: z.string().optional(),
    situation: z.string().optional(),
    cast: z.array(castSchema).min(1).optional(),
    options: z.record(z.string(), optionTextOverride).optional(),
  })
  .strict();

export const scenarioSchema = z
  .object({
    id: z.string().regex(/^s\d\d$/),
    number: z.number().int(),
    title: z.string(),
    competency: z.string(),
    anchors: z.array(z.string()).min(1),
    you: z.string(),
    situation: z.string(),
    cast: z.array(castSchema).min(1),
    options: z
      .array(
        z
          .object({
            id: z.string(),
            label: z.string(),
            description: z.string().optional(),
            effects,
            energy: z.number().int().min(0).max(3),
            delayed: delayed.optional(),
            outcome: z.string().optional(),
            flag: z.string().optional(),
          })
          .strict(),
      )
      .min(2),
    callbacks: z.array(
      z
        .object({
          flag: z.string(),
          enter: effects.optional(),
          options: z.union([z.literal("all"), z.array(z.string())]).optional(),
          add: effects.optional(),
          set: effects.optional(),
          addDelayed: delayed.optional(),
          energy: z.number().int().min(0).max(3).optional(),
          note: z.string(),
        })
        .strict(),
    ),
    debrief: z.string(),
    floating: z.boolean(),
    variants: z.object({ office: variantSchema.optional(), shopfloor: variantSchema.optional() }).strict().optional(),
  })
  .strict();

const chapterSchema = z.array(
  z
    .object({
      id: z.string(),
      environment: z.enum(["office", "shopfloor"]),
      level: z.enum(["no_authority", "first_line", "senior"]),
      scenarios: z.array(z.string()).min(1),
      floating: z.array(z.string()),
    })
    .strict(),
);

/** English base scenarios by id. */
export const SCENARIOS: Record<string, Scenario> = Object.fromEntries(
  BASE.map((raw) => {
    const sc = scenarioSchema.parse(raw);
    return [sc.id, sc];
  }),
);

export const CHAPTERS: ChapterDef[] = chapterSchema.parse(chaptersJson);
export const REFERENCES: Record<string, string> = z.record(z.string(), z.string()).parse(referencesJson);

// ---- Localisation ----------------------------------------------------------

const castTextSchema = z
  .object({ name: z.string(), position: z.string(), details: z.string().optional(), aliases: z.array(z.string()).optional() })
  .strict();

const variantTextsSchema = z
  .object({
    you: z.string().optional(),
    situation: z.string().optional(),
    cast: z.record(z.string(), castTextSchema).optional(),
    options: z.record(z.string(), optionTextOverride).optional(),
  })
  .strict();

export const textsSchema = z
  .object({
    title: z.string(),
    competency: z.string(),
    you: z.string(),
    situation: z.string(),
    debrief: z.string(),
    cast: z.record(z.string(), castTextSchema),
    options: z.record(
      z.string(),
      z
        .object({
          label: z.string(),
          description: z.string().optional(),
          outcome: z.string().optional(),
          when: z.string().optional(),
          later: z.string().optional(),
        })
        .strict(),
    ),
    callbacks: z.record(z.string(), z.object({ note: z.string(), when: z.string().optional(), later: z.string().optional() }).strict()),
    variants: z.object({ office: variantTextsSchema.optional(), shopfloor: variantTextsSchema.optional() }).strict().optional(),
  })
  .strict();

export type ScenarioTexts = z.infer<typeof textsSchema>;
type VariantTexts = z.infer<typeof variantTextsSchema>;

function castToTexts(cast: CastMember[]) {
  return Object.fromEntries(
    cast.map((m) => [
      m.id,
      {
        name: m.name,
        position: m.position,
        ...(m.details !== undefined && { details: m.details }),
        ...(m.aliases !== undefined && { aliases: m.aliases }),
      },
    ]),
  );
}

function variantToTexts(v: ScenarioVariant): VariantTexts {
  return {
    ...(v.you !== undefined && { you: v.you }),
    ...(v.situation !== undefined && { situation: v.situation }),
    ...(v.cast && { cast: castToTexts(v.cast) }),
    ...(v.options && { options: v.options }),
  };
}

/** All translatable texts of a scenario (translation template and completeness tests). */
export function extractTexts(sc: Scenario): ScenarioTexts {
  const variants = sc.variants
    ? Object.fromEntries(Object.entries(sc.variants).map(([env, v]) => [env, variantToTexts(v!)]))
    : undefined;
  return {
    title: sc.title,
    competency: sc.competency,
    you: sc.you,
    situation: sc.situation,
    debrief: sc.debrief,
    cast: castToTexts(sc.cast),
    options: Object.fromEntries(
      sc.options.map((o) => [
        o.id,
        {
          label: o.label,
          ...(o.description !== undefined && { description: o.description }),
          ...(o.outcome !== undefined && { outcome: o.outcome }),
          ...(o.delayed && { when: o.delayed.when, later: o.delayed.outcome }),
        },
      ]),
    ),
    callbacks: Object.fromEntries(
      sc.callbacks.map((c) => [
        c.flag,
        { note: c.note, ...(c.addDelayed && { when: c.addDelayed.when, later: c.addDelayed.outcome }) },
      ]),
    ),
    ...(variants && { variants }),
  };
}

function need<T>(value: T | undefined, where: string): T {
  if (value === undefined) throw new Error(`Missing translation: ${where}`);
  return value;
}

/** Translates a variant: every text the base variant overrides must be translated. */
function localizeVariant(base: ScenarioVariant, t: VariantTexts | undefined, where: string): ScenarioVariant {
  const vt = need(t, where);
  return {
    ...(base.you !== undefined && { you: need(vt.you, `${where}.you`) }),
    ...(base.situation !== undefined && { situation: need(vt.situation, `${where}.situation`) }),
    ...(base.cast && {
      cast: base.cast.map((m) => {
        const c = need(vt.cast?.[m.id], `${where}.cast.${m.id}`);
        return { ...m, name: c.name, position: c.position, details: c.details, aliases: c.aliases };
      }),
    }),
    ...(base.options && {
      options: Object.fromEntries(
        Object.entries(base.options).map(([id, o]) => {
          const ot = need(vt.options?.[id], `${where}.options.${id}`);
          const pick = (k: keyof typeof o) => (o[k] !== undefined ? { [k]: need(ot[k], `${where}.options.${id}.${k}`) } : {});
          return [id, { ...pick("label"), ...pick("description"), ...pick("outcome"), ...pick("later") }];
        }),
      ),
    }),
  };
}

/** Applies texts to a base scenario. Throws if any text is missing. */
export function localizeScenario(base: Scenario, t: ScenarioTexts, label = base.id): Scenario {
  const opt = (id: string) => need(t.options[id], `${label} options.${id}`);
  return {
    ...base,
    title: t.title,
    competency: t.competency,
    you: t.you,
    situation: t.situation,
    debrief: t.debrief,
    cast: base.cast.map((m) => {
      const c = need(t.cast[m.id], `${label} cast.${m.id}`);
      return { ...m, name: c.name, position: c.position, details: c.details, aliases: c.aliases };
    }),
    options: base.options.map((o) => {
      const ot = opt(o.id);
      return {
        ...o,
        label: ot.label,
        description: o.description !== undefined ? need(ot.description, `${label} options.${o.id}.description`) : undefined,
        outcome: o.outcome !== undefined ? need(ot.outcome, `${label} options.${o.id}.outcome`) : undefined,
        delayed: o.delayed && {
          ...o.delayed,
          when: need(ot.when, `${label} options.${o.id}.when`),
          outcome: need(ot.later, `${label} options.${o.id}.later`),
        },
      };
    }),
    callbacks: base.callbacks.map((c) => {
      const ct = need(t.callbacks[c.flag], `${label} callbacks.${c.flag}`);
      return {
        ...c,
        note: ct.note,
        addDelayed: c.addDelayed && {
          ...c.addDelayed,
          when: need(ct.when, `${label} callbacks.${c.flag}.when`),
          outcome: need(ct.later, `${label} callbacks.${c.flag}.later`),
        },
      };
    }),
    variants: base.variants
      ? Object.fromEntries(
          Object.entries(base.variants).map(([env, v]) => [
            env,
            localizeVariant(v!, t.variants?.[env as Environment], `${label} variants.${env}`),
          ]),
        )
      : undefined,
  };
}

/** Uses the environment's variant texts where the scenario has one. Numbers never change. */
export function applyVariant(sc: Scenario, environment: Environment): Scenario {
  const v = sc.variants?.[environment];
  if (!v) return sc;
  return {
    ...sc,
    you: v.you ?? sc.you,
    situation: v.situation ?? sc.situation,
    cast: v.cast ?? sc.cast,
    options: sc.options.map((o) => {
      const ov = v.options?.[o.id];
      if (!ov) return o;
      return {
        ...o,
        label: ov.label ?? o.label,
        description: ov.description ?? o.description,
        outcome: ov.outcome ?? o.outcome,
        delayed: o.delayed && { ...o.delayed, outcome: ov.later ?? o.delayed.outcome },
      };
    }),
  };
}

const scenarioCache = new Map<string, Scenario>();

/** A scenario in the given locale (English base if there are no texts), optionally in an environment's variant. */
export function getScenario(id: string, locale: Locale, environment?: Environment): Scenario {
  const key = `${locale}:${id}:${environment ?? "-"}`;
  let sc = scenarioCache.get(key);
  if (!sc) {
    const base = SCENARIOS[id];
    if (!base) throw new Error(`Unknown scenario ${id}`);
    const texts = TEXTS[locale]?.[id];
    sc = texts ? localizeScenario(base, textsSchema.parse(texts), `${locale}:${id}`) : base;
    if (environment) sc = applyVariant(sc, environment);
    scenarioCache.set(key, sc);
  }
  return sc;
}

const chapterCache = new Map<string, Chapter>();

export function getChapter(id: string, locale: Locale): Chapter {
  const key = `${locale}:${id}`;
  let ch = chapterCache.get(key);
  if (!ch) {
    const def = CHAPTERS.find((c) => c.id === id);
    if (!def) throw new Error(`Unknown chapter ${id}`);
    const byId = Object.fromEntries(
      [...def.scenarios, ...def.floating].map((s) => [s, getScenario(s, locale, def.environment)]),
    );
    ch = buildChapter(def, byId);
    chapterCache.set(key, ch);
  }
  return ch;
}

export function chapterFor(environment: Environment, level: Level): ChapterDef {
  const def = CHAPTERS.find((c) => c.environment === environment && c.level === level);
  if (!def) throw new Error(`No chapter for ${environment}/${level}`);
  return def;
}
