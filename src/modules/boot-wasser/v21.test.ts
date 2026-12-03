// Tests for update v2.1 (docs/claude_code_tasks_v2_1.md).
import { describe, expect, it } from "vitest";
import { advance, availableOptions, choose, resolveOption, startChapter } from "./engine";
import { LOCALES } from "./i18n";
import { CHAPTERS, getChapter, getScenario, SCENARIOS } from "./scenarios";
import type { Chapter, GameState, Scenario } from "./types";
import { METRIC_KEYS } from "./types";

const all = Object.values(SCENARIOS);

/** Every subset of the flags this scenario's callbacks react to. */
function flagCombinations(sc: Scenario): string[][] {
  const flags = [...new Set(sc.callbacks.map((c) => c.flag))];
  return Array.from({ length: 2 ** flags.length }, (_, mask) => flags.filter((_, i) => mask & (1 << i)));
}

describe("1. no free lunch, also under callbacks", () => {
  it.each(all)("$id: every option costs something for every flag combination", (sc) => {
    const base = startChapter({ id: "t", environment: "office", level: "first_line", scenarios: [sc], energy: 10 }).state;
    for (const flags of flagCombinations(sc)) {
      for (const o of sc.options) {
        const r = resolveOption({ ...base, flags }, sc, o.id);
        const deltas = [...METRIC_KEYS.map((k) => r.effects[k] ?? 0), ...r.delayed.flatMap((d) => METRIC_KEYS.map((k) => d.effects[k] ?? 0))];
        expect(deltas.some((d) => d < 0), `${sc.id}${o.id} with [${flags}]`).toBe(true);
      }
    }
  });
});

describe("2. delayed effects have today and later texts", () => {
  it.each(LOCALES)("%s: every delayed effect has a non-empty today text, later text and label", (loc) => {
    for (const env of ["office", "shopfloor"] as const) {
      for (const id of Object.keys(SCENARIOS)) {
        const sc = getScenario(id, loc, env);
        for (const o of sc.options) {
          if (!o.delayed) continue;
          expect(o.outcome?.trim(), `${loc}/${env}/${id}${o.id} today`).toBeTruthy();
          expect(o.delayed.outcome.trim(), `${loc}/${env}/${id}${o.id} later`).toBeTruthy();
          expect(o.delayed.when.trim(), `${loc}/${env}/${id}${o.id} label`).toBeTruthy();
          expect(o.delayed.outcome).not.toBe(o.outcome);
        }
        for (const c of sc.callbacks) {
          if (!c.addDelayed) continue;
          expect(c.addDelayed.outcome.trim() && c.addDelayed.when.trim(), `${loc}/${id} ${c.flag}`).toBeTruthy();
        }
      }
    }
  });

  it("S17 A: today text no longer tells what happens next week", () => {
    const o = getScenario("s17", "en").options.find((x) => x.id === "A")!;
    expect(o.outcome).toBe("The section catches up on takt. Nobody says a word.");
    expect(o.delayed?.when).toBe("Next week");
    expect(o.delayed?.outcome).toMatch(/^Next week\. Two younger operators/);
  });
});

describe("3. chapter composition", () => {
  it("S16 is not in the chapters without formal authority; S15 stays", () => {
    for (const id of ["office_project", "shop_coordinator"]) {
      const def = CHAPTERS.find((c) => c.id === id)!;
      expect([...def.scenarios, ...def.floating]).not.toContain("s16");
      expect(def.floating).toContain("s15");
    }
  });
});

describe("4. shopfloor variants", () => {
  it.each(LOCALES)("%s: shop chapters use the shop variant of S12, S13, S15 and S16; office chapters the original", (loc) => {
    const find = (chapterId: string, id: string) => getChapter(chapterId, loc).scenarios.find((s) => s.id === id);
    expect(find("shop_senior", "s12")!.cast.map((m) => m.id)).toEqual(["josef", "board"]);
    expect(find("office_senior", "s12")!.cast.map((m) => m.id)).toEqual(["hannah", "board"]);
    expect(find("shop_senior", "s13")!.cast.find((m) => m.id === "ines")).toBeDefined();
    expect(find("shop_meister", "s15")!.cast.map((m) => m.id)).toEqual(["brandt", "lenka"]);
    expect(find("office_first", "s15")!.cast.map((m) => m.id)).toEqual(["brandt", "mia"]);
    expect(find("shop_meister", "s16")!.situation).not.toBe(find("office_first", "s16")!.situation);
  });

  it("variants change texts only: numbers, Energy, flags and callbacks stay identical", () => {
    for (const id of ["s12", "s13", "s15", "s16"]) {
      const office = getScenario(id, "en", "office");
      const shop = getScenario(id, "en", "shopfloor");
      const numbers = (s: Scenario) => s.options.map((o) => [o.id, o.effects, o.energy, o.delayed?.effects, o.delayed?.when, o.flag]);
      expect(numbers(shop)).toEqual(numbers(office));
      expect(shop.callbacks.map((c) => [c.flag, c.options, c.add, c.set])).toEqual(office.callbacks.map((c) => [c.flag, c.options, c.add, c.set]));
    }
  });

  it("no scenario in a shop chapter mentions engineers, gate reviews or design work (English)", () => {
    const hits: string[] = [];
    for (const def of CHAPTERS.filter((c) => c.environment === "shopfloor")) {
      for (const sc of getChapter(def.id, "en").scenarios) {
        const texts = [sc.title, sc.you, sc.situation, sc.debrief, sc.competency, ...sc.cast.flatMap((m) => [m.name, m.position, m.details ?? ""]), ...sc.options.flatMap((o) => [o.label, o.description ?? "", o.outcome ?? "", o.delayed?.outcome ?? ""])];
        for (const t of texts) if (/engineer|gate review|design/i.test(t)) hits.push(`${def.id}/${sc.id}: ${t}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

describe("new callbacks within chapters", () => {
  it("office_project: S1 A/B set MAREK_COLD/MAREK_ALLY, which change S3 D", () => {
    const c = ch("office_project");
    for (const [first, team] of [["A", -3], ["B", -1], ["C", -2]] as const) {
      let s = choose(startChapter(c).state, c, first);
      s = advance(s, c).state;
      s = choose(s, c, "A");
      s = advance(s, c).state; // now at S3
      expect(c.scenarios[s.index]!.id).toBe("s03");
      expect(resolveOption(s, c.scenarios[s.index]!, "D").effects.team).toBe(team);
    }
  });

  it("shop_coordinator: S17 B sets SNITCH_LABEL (S18 B/C Team −1); S18 C sets ROTATION_RESET (S19 C costs 2)", () => {
    const c = ch("shop_coordinator");
    let s = advance(choose(startChapter(c).state, c, "B"), c).state;
    expect(resolveOption(s, c.scenarios[1]!, "B").effects.team).toBe(-2);
    expect(resolveOption(s, c.scenarios[1]!, "C").effects.team).toBe(0);
    s = advance(choose(s, c, "C"), c).state;
    const r = resolveOption(s, c.scenarios[2]!, "C");
    expect(r.energy).toBe(2);
    expect(r.effects).toEqual(c.scenarios[2]!.options.find((o) => o.id === "C")!.effects);
  });
});

function ch(id: string): Chapter {
  return getChapter(id, "en");
}

describe("5. README demo route (shop_coordinator: S17 C → S18 C → S19 C → S15)", () => {
  it("shows a delayed consequence card, a flag callback and options locked by Energy", () => {
    const c = ch("shop_coordinator");
    expect(c.energy).toBe(8);
    let s: GameState = startChapter(c).state;

    s = choose(s, c, "C"); // S17 C, Energy 2 → 6
    const toS18 = advance(s, c);
    s = toS18.state;
    // 1) consequence card at the start of S18: the "Safety audit" from S17 C
    expect(toS18.arrivals).toEqual([expect.objectContaining({ kind: "delayed", scenarioId: "s17", optionId: "C", text: "Safety audit" })]);

    s = advance(choose(s, c, "C"), c).state; // S18 C, Energy 3 → 3, sets ROTATION_RESET
    expect(s.energy).toBe(3);
    // 2) callback: S19 C costs 2 instead of 3 and shows the callback text
    const s19 = c.scenarios[s.index]!;
    expect(s19.id).toBe("s19");
    const r = resolveOption(s, s19, "C");
    expect(r.energy).toBe(2);
    expect(r.notes).toEqual([expect.stringMatching(/rotation board/)]);
    s = choose(s, c, "C");
    expect(s.history.at(-1)!.notes).toHaveLength(1);
    expect(s.energy).toBe(1);

    // 3) locked options: in S15 with Energy 1, B and C (Energy 2) are locked
    s = advance(s, c).state;
    const s15 = c.scenarios[s.index]!;
    expect(s15.id).toBe("s15");
    expect(availableOptions(s, s15).map((o) => o.id)).toEqual(["A"]);
  });
});
