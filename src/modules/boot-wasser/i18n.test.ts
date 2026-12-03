import { describe, expect, it } from "vitest";
import { LOCALES } from "./i18n";
import { extractTexts, getChapter, getScenario, localizeScenario, SCENARIOS } from "./scenarios";
import { TEXTS } from "./scenarioData";

/** Sorted list of all key paths in an object (to compare translation completeness). */
function keyPaths(o: unknown, prefix = ""): string[] {
  if (o === null || typeof o !== "object" || Array.isArray(o)) return [prefix];
  return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k)).sort();
}
const withoutAliases = (keys: string[]) => keys.filter((k) => !k.endsWith(".aliases"));

describe("scenario localisation", () => {
  it("round-trips: applying the English texts gives the base scenario", () => {
    for (const sc of Object.values(SCENARIOS)) expect(localizeScenario(sc, extractTexts(sc))).toEqual(sc);
  });

  it.each(LOCALES.filter((l) => l !== "en"))("%s: every scenario has a translation with exactly the base text keys", (loc) => {
    for (const id of Object.keys(SCENARIOS)) {
      expect(TEXTS[loc]?.[id], `${loc}/${id} missing`).toBeDefined();
      const sc = getScenario(id, loc);
      expect(withoutAliases(keyPaths(extractTexts(sc))), `${loc}/${id}`).toEqual(withoutAliases(keyPaths(extractTexts(SCENARIOS[id]!))));
      // only texts change; numbers, flags and Energy stay identical
      const numbers = (s: typeof sc) => s.options.map((o) => [o.id, o.effects, o.energy, o.delayed?.effects, o.flag]);
      expect(numbers(sc)).toEqual(numbers(SCENARIOS[id]!));
      expect(sc.title).not.toBe(SCENARIOS[id]!.title);
    }
  });

  it.each(LOCALES)("%s: all chapters build", (loc) => {
    for (const id of ["office_project", "office_first", "office_senior", "shop_coordinator", "shop_meister", "shop_senior"]) {
      expect(getChapter(id, loc).scenarios.length).toBeGreaterThan(0);
    }
  });
});
