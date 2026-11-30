import "server-only";
import { cleanSummary, type ManagerTopic, type RequestSummary } from "@/domain/manager-request";
import { ok } from "@/domain/result";
import { db, type Db, type Tx } from "../db/client";
import { events } from "../db/schema";
import type { Session } from "./sessions";

/**
 * Calls for a human in the shared manager feed. Every demo visitor sees the feed, so a request
 * carries a fixed topic and a cleaned one-line summary per language, never the buyer's raw words.
 * Written by the assistant, by the gift certificate form and by the shop's background activity.
 */
export async function recordManagerRequest(x: Db | Tx, alias: string, topic: ManagerTopic, summary: RequestSummary, orderNumber?: number): Promise<void> {
  const reasons: RequestSummary = {};
  for (const lang of ["ru", "en"] as const) {
    const text = summary[lang];
    if (text) reasons[lang] = cleanSummary(text, lang);
  }
  await x.insert(events).values({ orderNumber: orderNumber ?? null, type: "manager_called", payload: { alias, topic, reasons } });
}

/** A buyer (through Sonya or a form) asks for a manager. */
export async function callManager(session: Session, topic: ManagerTopic, summary: RequestSummary, orderNumber?: number) {
  await recordManagerRequest(db(), session.alias, topic, summary, orderNumber);
  return ok({ called: true });
}
