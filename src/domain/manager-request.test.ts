import { describe, expect, it } from "vitest";
import { cleanSummary, SUMMARY_MAX, topicLine } from "./manager-request";

describe("manager request summary for the shared feed", () => {
  it("keeps a plain summary and order numbers", () => {
    expect(cleanSummary("Хочет отменить заказ №1047: передумала")).toBe("Хочет отменить заказ №1047: передумала");
  });

  it("strips phones, e-mails, links and handles", () => {
    const text = "Перезвоните +7 (999) 123-45-67, пишите a.b@mail.ru или @someone, сайт https://x.io/y";
    const clean = cleanSummary(text);
    expect(clean).not.toMatch(/999|mail\.ru|someone|x\.io/);
    expect(clean).toContain("[номер]");
    expect(clean).toContain("[почта]");
  });

  it("cuts a long summary on a word boundary", () => {
    const clean = cleanSummary("слово ".repeat(60));
    expect(clean.length).toBeLessThanOrEqual(SUMMARY_MAX);
    expect(clean.endsWith("…")).toBe(true);
  });

  it("masks contacts in the language of the summary", () => {
    expect(cleanSummary("Call me at +1 (415) 555-0134", "en")).toBe("Call me at [number]");
  });
});

describe("a request shown in a feed of another language", () => {
  it("falls back to a neutral line by topic, with the order number", () => {
    expect(topicLine("cancel", "en", 1047)).toBe("Wants to cancel an order (#1047)");
    expect(topicLine("cancel", "ru", 1047)).toBe("Хочет отменить заказ №1047");
    expect(topicLine("certificate", "en", null)).toBe("Asks for a gift card");
  });
});
