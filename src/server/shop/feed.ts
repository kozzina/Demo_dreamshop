import "server-only";
import { desc, eq, gt } from "drizzle-orm";
import { db } from "../db/client";
import { events, orders } from "../db/schema";
import { maybeAddActivity } from "./activity";
import { toFeedEvent } from "./feed-event";
import { advanceStaleOrders } from "./orders";
import type { FeedEvent } from "@/shared/contract";

export const FEED_SIZE = 50;

/** Unreadable events are logged once per server instance, not on every poll of every phone. */
const reported = new Set<number>();

/**
 * The shared manager feed: the latest events of all buyers, newest first.
 * `afterId` lets the phone on the site poll for new events only.
 */
export async function listFeed(viewerSessionId: string | null, afterId = 0): Promise<FeedEvent[]> {
  await advanceStaleOrders();
  // The shop is never silent for long while someone watches: see activity.ts.
  await maybeAddActivity().catch((err) => console.error("[activity]", err));
  const rows = await db()
    .select({ event: events, orderStatus: orders.status, sessionId: orders.sessionId })
    .from(events)
    .leftJoin(orders, eq(orders.number, events.orderNumber))
    .where(gt(events.id, afterId))
    .orderBy(desc(events.id))
    .limit(FEED_SIZE);
  return rows.flatMap(({ event, orderStatus, sessionId }) => {
    const feedEvent = toFeedEvent(event, { orderStatus, mine: viewerSessionId !== null && sessionId === viewerSessionId });
    if (!feedEvent && !reported.has(event.id)) {
      reported.add(event.id);
      console.error("[feed] unreadable event left out", event.id, event.type);
    }
    return feedEvent ? [feedEvent] : [];
  });
}
