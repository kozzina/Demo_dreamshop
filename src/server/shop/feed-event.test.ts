import { describe, expect, it } from "vitest";
import { toFeedEvent, type StoredEvent } from "./feed-event";

const AT = new Date("2026-11-30T09:00:00Z");
const row = (type: StoredEvent["type"], payload: unknown, orderNumber: number | null = 1047): StoredEvent => ({ id: 7, type, orderNumber, payload, createdAt: AT });
const context = { orderStatus: "accepted" as const, mine: true };

describe("toFeedEvent", () => {
  it("turns a new order into a typed event with the buyer's number and names in both languages", () => {
    const payload = {
      alias: "Покупатель 12",
      items: [{ slug: "forest-cabin", name: "Домик в лесу", qty: 2, night: "2026-12-01", price: "$8.90" }],
      total: "$17.80",
    };
    expect(toFeedEvent(row("order_created", payload), context)).toEqual({
      id: 7,
      type: "order_created",
      orderNumber: 1047,
      orderStatus: "accepted",
      mine: true,
      createdAt: AT.toISOString(),
      buyer: 12,
      items: [{ name: { ru: "Домик в лесу", en: "Forest Cabin" }, qty: 2, night: "2026-12-01" }],
      total: "$17.80",
    });
  });

  it("keeps the stored name of a dream that is no longer in the catalogue", () => {
    const payload = { alias: "Покупатель 3", items: [{ slug: "gone-dream", name: "Ушедший сон", qty: 1, night: "2026-12-01" }], total: "$5.00" };
    const event = toFeedEvent(row("order_created", payload), context);
    expect(event).toMatchObject({ items: [{ name: { ru: "Ушедший сон", en: "Ушедший сон" } }] });
  });

  it("shows a buyer without a number as just a buyer", () => {
    expect(toFeedEvent(row("order_created", { alias: "Покупатель", items: [], total: "$0.00" }), context)).toMatchObject({ buyer: null });
  });

  it("names a dream running low in both languages", () => {
    const event = toFeedEvent(row("low_stock", { slug: "space-walk", name: "Выход в открытый космос", left: 1 }, null), context);
    expect(event).toMatchObject({ type: "low_stock", dream: { ru: "Выход в открытый космос", en: "Spacewalk" }, left: 1 });
  });

  it("reads a call for a manager with a topic and summaries in both languages", () => {
    const payload = { alias: "Покупатель 5", topic: "certificate", reasons: { ru: "Подарочный сертификат на $25", en: "Gift card for $25" }, reason: "Подарочный сертификат на $25" };
    expect(toFeedEvent(row("manager_called", payload, null), context)).toMatchObject({
      type: "manager_called",
      buyer: 5,
      topic: "certificate",
      summary: { ru: "Подарочный сертификат на $25", en: "Gift card for $25" },
    });
  });

  it("reads an older call with a topic and only the Russian reason", () => {
    const event = toFeedEvent(row("manager_called", { alias: "Покупатель 2", topic: "cancel", reason: "Хочет отменить заказ" }), context);
    expect(event).toMatchObject({ topic: "cancel", summary: { ru: "Хочет отменить заказ" } });
  });

  it("cleans the raw reason of the oldest calls, written before topics existed", () => {
    const event = toFeedEvent(row("manager_called", { alias: "Покупатель 1", reason: "Позвоните мне +7 912 345-67-89" }, null), context);
    expect(event).toMatchObject({ topic: null, summary: { ru: "Позвоните мне [номер]" } });
  });

  it("treats an unknown topic as no topic", () => {
    expect(toFeedEvent(row("manager_called", { alias: "Покупатель 1", topic: "refund", reasons: { en: "Wants money back" } }), context)).toMatchObject({ topic: null, summary: { en: "Wants money back" } });
  });

  it("passes status moves and payments through with the order's current status", () => {
    expect(toFeedEvent(row("status_changed", { from: "new", to: "accepted", by: "auto" }), context)).toEqual({
      id: 7,
      type: "status_changed",
      orderNumber: 1047,
      orderStatus: "accepted",
      mine: true,
      createdAt: AT.toISOString(),
    });
    expect(toFeedEvent(row("payment_passed", { total: "$8.90" }), context)).toMatchObject({ type: "payment_passed" });
  });

  it("skips events it cannot read instead of passing them on", () => {
    expect(toFeedEvent(row("order_created", { alias: "Покупатель 1", items: "two dreams", total: "$1" }), context)).toBeNull();
    expect(toFeedEvent(row("order_created", { alias: "Покупатель 1", items: [], total: "$0.00" }, null), context)).toBeNull();
    expect(toFeedEvent(row("low_stock", { slug: "space-walk" }), context)).toBeNull();
  });
});
