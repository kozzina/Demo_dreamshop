import { describe, expect, it } from "vitest";
import { langFromTelegram, localePath, routeOf } from "./lang";

describe("the buyer's language", () => {
  it("is Russian for Russian Telegram clients and English for everyone else", () => {
    expect(langFromTelegram("ru")).toBe("ru");
    expect(langFromTelegram(undefined)).toBe("ru");
    expect(langFromTelegram("en")).toBe("en");
    expect(langFromTelegram("en-GB")).toBe("en");
    expect(langFromTelegram("de")).toBe("en");
  });

  it("maps shop routes to the English prefix and back", () => {
    expect(localePath("ru", "/app/cart")).toBe("/app/cart");
    expect(localePath("en", "/app/cart")).toBe("/en/app/cart");
    expect(routeOf("/en/app/cart")).toBe("/app/cart");
    expect(routeOf("/en")).toBe("/");
    expect(routeOf("/app")).toBe("/app");
    expect(routeOf("/entry")).toBe("/entry");
  });
});
