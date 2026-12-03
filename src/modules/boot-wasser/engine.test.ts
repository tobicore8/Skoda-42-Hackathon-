import { describe, expect, it } from "vitest";
import { advance, availableOptions, choose, clamp, isCapsized, resolveOption, startChapter } from "./engine";
import { CHAPTERS, getChapter, REFERENCES, SCENARIOS } from "./scenarios";
import type { Chapter, GameState } from "./types";
import { METRIC_KEYS } from "./types";

const ch = (id: string): Chapter => getChapter(id, "en");
/** A state positioned at the scenario with the given id, with chosen flags/metrics. */
function at(chapter: Chapter, scenarioId: string, patch: Partial<GameState> = {}): GameState {
  const index = chapter.scenarios.findIndex((s) => s.id === scenarioId);
  if (index < 0) throw new Error(`${scenarioId} not in ${chapter.id}`);
  const base = startChapter(chapter).state;
  const history = chapter.scenarios.slice(0, index).map((s) => ({ scenarioId: s.id, optionId: "A", energy: 0, effects: {}, delayed: [], notes: [] }));
  return { ...base, index, history, ...patch };
}

describe("content rules (docs/leadership_init_v2.md)", () => {
  const all = Object.values(SCENARIOS);
  it("has 25 scenarios and six chapters that reference existing scenarios", () => {
    expect(all).toHaveLength(25);
    expect(CHAPTERS.map((c) => c.id)).toEqual(["office_project", "office_first", "office_senior", "shop_coordinator", "shop_meister", "shop_senior"]);
    for (const c of CHAPTERS) for (const id of [...c.scenarios, ...c.floating]) expect(SCENARIOS[id], id).toBeDefined();
  });

  it("gives each chapter 2 Energy per scenario, floating scenarios included", () => {
    expect(CHAPTERS.map((c) => ch(c.id).energy)).toEqual([8, 18, 12, 8, 14, 12]);
  });

  it.each(all)("$id: every option lowers at least one metric (immediate or delayed) and stays within −3..+2", (sc) => {
    for (const o of sc.options) {
      const deltas = [...Object.values(o.effects), ...Object.values(o.delayed?.effects ?? {})];
      expect(deltas.some((d) => d < 0), `${sc.id}${o.id} has no cost`).toBe(true);
      for (const d of deltas) expect(d).toBeGreaterThanOrEqual(-3), expect(d).toBeLessThanOrEqual(2);
      expect(o.energy).toBeGreaterThanOrEqual(0);
      expect(o.energy).toBeLessThanOrEqual(3);
    }
  });

  it("every callback refers to a flag some option sets, and every anchor has a reference", () => {
    const flags = new Set(all.flatMap((s) => s.options.flatMap((o) => (o.flag ? [o.flag] : []))));
    for (const sc of all) {
      for (const cb of sc.callbacks) expect(flags.has(cb.flag), `${sc.id} ${cb.flag}`).toBe(true);
      for (const a of sc.anchors) expect(REFERENCES[a], a).toBeDefined();
    }
  });
});

describe("start and choosing", () => {
  it("starts with all metrics at 5 and the chapter's Energy", () => {
    const { state } = startChapter(ch("office_project"));
    expect(state.metrics).toEqual({ team: 5, standing: 5, result: 5 });
    expect(state.energy).toBe(8);
    expect(state.index).toBe(0);
  });

  it("applies effects, spends Energy and sets flags", () => {
    const c = ch("office_first");
    const s = choose(startChapter(c).state, c, "B"); // s04 B: T-2 S+2, energy 0, DISTANT
    expect(s.metrics).toEqual({ team: 3, standing: 7, result: 5 });
    expect(s.energy).toBe(18);
    expect(s.flags).toEqual(["DISTANT"]);
    const s2 = choose(startChapter(c).state, c, "C"); // energy 2
    expect(s2.energy).toBe(16);
  });

  it("only offers affordable options; at 0 Energy only 0-cost options", () => {
    const c = ch("office_project");
    const s = { ...startChapter(c).state, energy: 0 };
    expect(availableOptions(s, c.scenarios[0]!).map((o) => o.id)).toEqual(["A"]);
    expect(() => choose(s, c, "B")).toThrow();
    const s2 = { ...s, energy: 2 };
    expect(availableOptions(s2, c.scenarios[0]!).map((o) => o.id)).toEqual(["A", "C"]);
  });

  it("falls back to the cheapest options when nothing is affordable (scenario 3 has no 0-cost option)", () => {
    const c = ch("office_project");
    const s = at(c, "s03", { energy: 0 });
    expect(availableOptions(s, c.scenarios[2]!).map((o) => o.id)).toEqual(["A", "D"]);
    expect(choose(s, c, "A").energy).toBe(0);
  });

  it("does not allow deciding twice", () => {
    const c = ch("office_project");
    const s = choose(startChapter(c).state, c, "A");
    expect(() => choose(s, c, "A")).toThrow();
  });
});

describe("delayed effects", () => {
  it("arrive at the start of the next scenario, not before", () => {
    const c = ch("shop_coordinator");
    let s = choose(startChapter(c).state, c, "A"); // s17 A: T+1 R+1, delayed S-2 R-1
    expect(s.metrics).toEqual({ team: 6, standing: 5, result: 6 });
    const { state, arrivals } = advance(s, c);
    expect(arrivals).toEqual([expect.objectContaining({ kind: "delayed", effects: { standing: -2, result: -1 }, text: "Next week", optionId: "A" })]);
    expect(state.metrics).toEqual({ team: 6, standing: 3, result: 5 });
    expect(state.pending).toHaveLength(0);
    s = state;
    expect(s.index).toBe(1);
  });

  it("arrive at chapter end when set in the last scenario", () => {
    const c = ch("office_first");
    const s = choose(at(c, "s16"), c, "A"); // s16 A: delayed R-2
    const { state, arrivals } = advance(s, c);
    expect(state.finished).toBe(true);
    expect(arrivals[0]!.effects).toEqual({ result: -2 });
  });
});

describe("callbacks from earlier flags", () => {
  it("'set' replaces a value (s08: BLURRED_BOUNDARY makes B Result +1 instead of +2)", () => {
    const c = ch("office_first");
    expect(resolveOption(at(c, "s08"), c.scenarios[4]!, "B").effects).toEqual({ team: -1, standing: 1, result: 2 });
    const r = resolveOption(at(c, "s08", { flags: ["BLURRED_BOUNDARY"] }), c.scenarios[4]!, "B");
    expect(r.effects).toEqual({ team: -1, standing: 1, result: 1 });
    expect(r.notes).toHaveLength(1);
  });

  it("'add' on all options (s12: HANNAH_CYNIC Team −1 everywhere) and on some (HANNAH_ALLY +1 on C, D)", () => {
    const c = ch("office_senior");
    const sc = c.scenarios[1]!;
    expect(resolveOption(at(c, "s12", { flags: ["HANNAH_CYNIC"] }), sc, "B").effects.team).toBe(-4);
    expect(resolveOption(at(c, "s12", { flags: ["HANNAH_ALLY"] }), sc, "D").effects.team).toBe(3);
    expect(resolveOption(at(c, "s12", { flags: ["HANNAH_ALLY"] }), sc, "A").effects.team).toBe(1);
  });

  it("'enter' applies when the scenario starts (s09: DISTANT → Team −1)", () => {
    const c = ch("office_first");
    const s8 = choose(at(c, "s08", { flags: ["DISTANT"] }), c, "A");
    const { state, arrivals } = advance(s8, c);
    expect(state.index).toBe(5);
    expect(arrivals.some((a) => a.kind === "enter" && a.effects.team === -1)).toBe(true);
  });

  it("'addDelayed' adds a later consequence (s25: SHORTCUT_NORM on A)", () => {
    const c = ch("shop_senior");
    const s = choose(at(c, "s25", { flags: ["SHORTCUT_NORM"] }), c, "A");
    expect(s.pending.map((p) => p.effects)).toEqual([{ standing: -2, result: -2 }]);
  });

  it("flags set earlier in the same chapter change later scenarios when actually played", () => {
    const c = ch("office_first");
    let s = choose(startChapter(c).state, c, "A"); // s04 A sets BLURRED_BOUNDARY
    for (const id of ["A", "C", "C"]) {
      s = advance(s, c).state;
      s = choose(s, c, id);
    } // s05 A, s06 C, s07 C
    s = advance(s, c).state; // now at s08
    expect(c.scenarios[s.index]!.id).toBe("s08");
    expect(resolveOption(s, c.scenarios[s.index]!, "B").effects.result).toBe(1);
  });
});

describe("capsizing", () => {
  it.each(METRIC_KEYS)("capsizes when %s reaches 0 and ends the chapter", (k) => {
    const c = ch("office_project");
    const s = { ...startChapter(c).state, metrics: { team: 5, standing: 5, result: 5, [k]: 1 } };
    const option = c.scenarios[0]!.options.find((o) => (o.effects[k] ?? 0) < 0)!;
    const after = choose(s, c, option.id);
    expect(after.metrics[k]).toBe(0);
    expect(after.capsized).toBe(true);
    expect(() => advance(after, c)).toThrow();
  });

  it("a delayed effect can capsize the boat", () => {
    const c = ch("shop_coordinator");
    const s = choose({ ...startChapter(c).state, metrics: { team: 5, standing: 2, result: 5 } }, c, "A");
    expect(s.capsized).toBe(false);
    expect(advance(s, c).state.capsized).toBe(true);
  });

  it("does not capsize at 1, and clamps to 0..10", () => {
    expect(isCapsized({ team: 1, standing: 1, result: 1 })).toBe(false);
    expect(clamp(-2)).toBe(0);
    expect(clamp(13)).toBe(10);
  });
});

describe("full playthrough", () => {
  it.each(CHAPTERS.map((c) => c.id))("%s can be played to the end with the cheapest options", (id) => {
    const c = ch(id);
    let s = startChapter(c).state;
    while (!s.finished && !s.capsized) {
      const sc = c.scenarios[s.index]!;
      const opt = [...availableOptions(s, sc)].sort((a, b) => a.energy - b.energy)[0]!;
      s = choose(s, c, opt.id);
      if (s.capsized) break;
      s = advance(s, c).state;
    }
    expect(s.finished || s.capsized).toBe(true);
    expect(s.energy).toBeGreaterThanOrEqual(0);
  });
});
