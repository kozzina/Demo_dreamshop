import { z } from "zod";
import { findDream } from "@/domain/catalog";
import { cleanSummary, MANAGER_TOPICS, type RequestSummary } from "@/domain/manager-request";
import type { OrderStatus } from "@/domain/order";
import type { FeedEvent, LocalizedName } from "@/shared/contract";
import type { Lang } from "@/shared/lang";

/**
 * The only place that knows how feed events are stored. The payload is free-form JSON written over
 * the life of the demo, so older events have older shapes:
 * - buyers are stored as «Покупатель 12» (drizzle/0002_numbered_buyers.sql); the feed sends the number;
 * - dreams are stored with their slug and Russian name; the feed sends the name in both languages;
 * - calls for a manager: first a raw `reason`, then `topic` + a cleaned `reason`, now `topic` + `reasons`
 *   per language (with `reason` kept as the Russian one).
 * Everything leaves here typed and cleaned, so the manager phone only shows what it gets.
 */

export interface StoredEvent {
  id: number;
  type: FeedEvent["type"];
  orderNumber: number | null;
  payload: unknown;
  createdAt: Date;
}

/** What the feed query knows about the event's order. */
export interface EventContext {
  orderStatus: OrderStatus | null;
  mine: boolean;
}

const Alias = z.string().optional();

const OrderCreated = z.object({
  alias: Alias,
  items: z.array(z.object({ slug: z.string().optional(), name: z.string().optional(), qty: z.number().int(), night: z.string() })),
  total: z.string(),
});

const LowStock = z.object({ slug: z.string().optional(), name: z.string().optional(), left: z.number().int() });

const ManagerCalled = z.object({
  alias: Alias,
  // An unknown topic is shown as no topic rather than dropping the request.
  topic: z.enum(MANAGER_TOPICS).optional().catch(undefined),
  reasons: z.object({ ru: z.string().optional(), en: z.string().optional() }).optional(),
  reason: z.string().optional(),
});

/** «Покупатель 12» → 12; anything without a trailing number is just «a buyer». */
function buyerNumber(alias: string | undefined): number | null {
  const match = alias?.match(/(\d+)\s*$/);
  return match ? Number(match[1]) : null;
}

/** A dream no longer in the catalogue keeps the name it was stored with. */
function dreamName(slug: string | undefined, stored: string | undefined): LocalizedName {
  const dream = slug ? findDream(slug) : undefined;
  return dream ? { ...dream.name } : { ru: stored ?? slug ?? "", en: stored ?? slug ?? "" };
}

/** Summaries are cleaned when written; the oldest ones were not, so every one is cleaned again here. */
function requestSummary({ reasons, reason }: z.infer<typeof ManagerCalled>): RequestSummary {
  const raw: RequestSummary = reasons ?? (reason ? { ru: reason } : {});
  const summary: RequestSummary = {};
  for (const lang of ["ru", "en"] as const satisfies Lang[]) {
    const text = raw[lang];
    if (text) summary[lang] = cleanSummary(text, lang);
  }
  return summary;
}

/** One stored event as the feed sends it, or null if it cannot be read (it is then left out). */
export function toFeedEvent(row: StoredEvent, context: EventContext): FeedEvent | null {
  const base = { id: row.id, orderNumber: row.orderNumber, orderStatus: context.orderStatus, mine: context.mine, createdAt: row.createdAt.toISOString() };
  switch (row.type) {
    case "order_created": {
      const payload = OrderCreated.safeParse(row.payload);
      if (!payload.success || row.orderNumber === null) return null;
      return {
        ...base,
        type: "order_created",
        orderNumber: row.orderNumber,
        buyer: buyerNumber(payload.data.alias),
        items: payload.data.items.map((item) => ({ name: dreamName(item.slug, item.name), qty: item.qty, night: item.night })),
        total: payload.data.total,
      };
    }
    case "low_stock": {
      const payload = LowStock.safeParse(row.payload);
      if (!payload.success) return null;
      return { ...base, type: "low_stock", dream: dreamName(payload.data.slug, payload.data.name), left: payload.data.left };
    }
    case "manager_called": {
      const payload = ManagerCalled.safeParse(row.payload);
      if (!payload.success) return null;
      return { ...base, type: "manager_called", buyer: buyerNumber(payload.data.alias), topic: payload.data.topic ?? null, summary: requestSummary(payload.data) };
    }
    case "status_changed":
    case "payment_passed":
      return { ...base, type: row.type };
  }
}
