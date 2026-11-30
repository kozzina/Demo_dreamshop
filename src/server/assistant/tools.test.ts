import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { TOOLS, parseToolInput } = await import("./tools");

describe("assistant tools", () => {
  // The model was chosen by test runs on exactly these tool definitions (eval/): a change here
  // changes what Sonya sees, so it should be deliberate and re-checked with the eval.
  it("show the model the same definitions", () => {
    expect(JSON.stringify(TOOLS, null, 1)).toMatchSnapshot();
  });

  it("validate input with the schema the model sees", () => {
    expect(parseToolInput("add_to_cart", { slug: "forest-cabin", qty: 2, night: "tomorrow" })).toEqual({ slug: "forest-cabin", qty: 2, night: "tomorrow" });
    expect(() => parseToolInput("add_to_cart", { slug: "forest-cabin", qty: 0 })).toThrow();
    expect(() => parseToolInput("update_cart", { slug: "forest-cabin", qty: -1 })).toThrow();
    expect(parseToolInput("update_cart", { slug: "forest-cabin", qty: 0 })).toEqual({ slug: "forest-cabin", qty: 0 });
    expect(() => parseToolInput("call_manager", { topic: "refund", summary: "x" })).toThrow();
    // Extra fields are dropped, as before, rather than failing the call.
    expect(parseToolInput("get_cart", { extra: 1 })).toEqual({});
    expect(parseToolInput("get_product", { slug: "cat-cafe", note: "x" })).toEqual({ slug: "cat-cafe" });
  });
});
