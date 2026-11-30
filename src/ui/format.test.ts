import { describe, expect, it } from "vitest";
import { errorMessage, minutesLabel, plural, typo } from "./format";

describe("Russian plurals", () => {
  it.each([
    [1, "сон"],
    [3, "сна"],
    [5, "снов"],
    [11, "снов"],
    [21, "сон"],
    [24, "сна"],
  ])("%i → %s", (n, word) => {
    expect(plural(n, ["сон", "сна", "снов"])).toBe(word);
  });
});

describe("English formats", () => {
  it("labels durations and errors in English", () => {
    expect(minutesLabel(90, "en")).toBe("1 hr 30 min");
    expect(minutesLabel(40, "en")).toBe("40 min");
    expect(errorMessage({ error: "not_enough_stock", details: { available: 2 } }, "en")).toBe("Only 2 left.");
    expect(errorMessage({ error: "night_conflict", details: { reason: "too_many_dreams" } }, "en")).toMatch(/two dreams/);
  });

  it("keeps English short words off the end of a line", () => {
    expect(typo("Pick a night for the dream", "en")).toBe("Pick a\u00a0night for\u00a0the\u00a0dream");
  });
});

