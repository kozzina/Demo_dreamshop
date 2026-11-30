import "server-only";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "../db/client";
import type { Lang } from "@/shared/lang";
import { sessions } from "../db/schema";

export type Channel = "web" | "telegram";
export type { Lang };

/** Sessions live a day: long enough to try the demo, short enough to keep nothing for long. */
export const SESSION_TTL_HOURS = 24;

/**
 * Buyers in the shared feed are numbered, «Покупатель 12», from a database sequence
 * (drizzle/0002_numbered_buyers.sql). Real Telegram names are never stored. The feed reads
 * the number back in feed-event.ts. Also used for the shop's own background buyers.
 */
export const nextBuyerAlias = () => sql<string>`'Покупатель ' || nextval('buyer_number_seq')`;

export interface Session {
  id: string;
  channel: Channel;
  alias: string;
  lang: Lang;
  /** Set for Telegram buyers: where the bot sends their order updates. */
  telegramChatId: number | null;
}

type SessionRow = typeof sessions.$inferSelect;
const toSession = (row: SessionRow): Session => ({
  id: row.id,
  channel: row.channel,
  alias: row.alias,
  lang: row.lang,
  telegramChatId: row.telegramChatId,
});

export async function createSession(channel: Channel, lang: Lang, telegramChatId: number | null = null): Promise<Session> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600_000);
  const [row] = await db().insert(sessions).values({ channel, lang, alias: nextBuyerAlias(), telegramChatId, expiresAt }).returning();
  return toSession(row);
}

/**
 * One sandbox per Telegram chat: the bot chat and the mini app find the same session,
 * so what the assistant puts in the cart shows up in the mini app and the other way round.
 */
export async function telegramSession(chatId: number, lang: Lang): Promise<Session> {
  const [row] = await db()
    .select()
    .from(sessions)
    .where(and(eq(sessions.telegramChatId, chatId), gt(sessions.expiresAt, new Date())))
    .orderBy(desc(sessions.expiresAt))
    .limit(1);
  return row ? toSession(row) : createSession("telegram", lang, chatId);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The session id works as a bearer token: random 122 bits, so it cannot be guessed. */
export async function findSession(id: string | null): Promise<Session | null> {
  if (!id || !UUID.test(id)) return null;
  const [row] = await db().select().from(sessions).where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date()))).limit(1);
  return row ? toSession(row) : null;
}
