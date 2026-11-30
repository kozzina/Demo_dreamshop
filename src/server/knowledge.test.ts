import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { dreamDetails } = await import("./knowledge");
const { CATALOG } = await import("@/domain/catalog");

describe("dream descriptions from the knowledge base", () => {
  it("reads teaser, scenes and notes of every dream", () => {
    const forest = dreamDetails("forest-cabin");
    expect(forest?.teaser).toMatch(/^Телефон не ловит/);
    expect(forest?.scenes[0]).toBe("тропинка через сосновый лес");
    expect(dreamDetails("no-alarm-sleep")?.scenes.length).toBeGreaterThan(0);
    expect(dreamDetails("first-snow")?.notes).toMatch(/декабре/);
    expect(dreamDetails("flight-over-city")?.mood).toEqual(["лёгкость", "свобода", "восторг"]);
  });

  it("reads the English knowledge base with the same structure", () => {
    const forest = dreamDetails("forest-cabin", "en");
    expect(forest?.teaser).toMatch(/^No signal/);
    expect(forest?.scenes[0]).toBe("a path through a pine forest");
    expect(dreamDetails("no-alarm-sleep", "en")?.scenes.length).toBeGreaterThan(0);
    expect(dreamDetails("first-snow", "en")?.notes).toMatch(/December/);
    expect(dreamDetails("flight-over-city", "en")?.mood).toEqual(["lightness", "freedom", "delight"]);
  });

  it("describes every dream in both languages, without Cyrillic in English", () => {
    for (const dream of CATALOG) {
      for (const lang of ["ru", "en"] as const) {
        const details = dreamDetails(dream.slug, lang);
        expect(details?.teaser, `${dream.slug} ${lang}`).toBeTruthy();
        expect(details?.mood.length, `${dream.slug} ${lang}`).toBeGreaterThan(0);
      }
      expect(JSON.stringify(dreamDetails(dream.slug, "en"))).not.toMatch(/[а-яё]/i);
    }
  });
});
