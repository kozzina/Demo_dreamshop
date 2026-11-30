import "server-only";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { cartTotal, describeCart, type Cart } from "@/domain/cart";
import { findDream, type DreamSlug } from "@/domain/catalog";
import { cents, formatUsd } from "@/domain/money";
import { cleanSummary, type ManagerTopic, type RequestSummary } from "@/domain/manager-request";
import { advance, nextStatus, type OrderStatus } from "@/domain/order";
import { fail, ok } from "@/domain/result";
import { db, type Tx } from "../db/client";
import { cartLines, events, orderItems, orders, sessions } from "../db/schema";
import { notifyBuyers } from "../telegram/notify";
import { loadCart, sessionStock } from "./cart";
import type { CartItem, OrderView } from "@/shared/contract";
import type { Lang } from "@/shared/lang";
import type { Session } from "./sessions";

/** If nobody presses a button in the manager feed, an order moves on by itself after this delay. */
export const AUTO_ADVANCE_SECONDS = 20;
const LOW_STOCK = 2;

/** Who an order belongs to: a buyer's session, or nobody for the shop's own background orders. */
export interface OrderOwner {
  sessionId: string | null;
  channel: "web" | "telegram";
  alias: string;
  telegramChatId: number | null;
}

/**
 * Writes an order, its items and its feed events inside the caller's transaction.
 * Shared by checkout and by the shop's background activity, so both look the same in the feed.
 */
export async function recordOrder(tx: Tx, owner: OrderOwner, cart: Cart, stockAfter?: (slug: DreamSlug) => number) {
  const total = cartTotal(cart);
  const [order] = await tx.insert(orders).values({ ...owner, totalCents: total }).returning();
  await tx.insert(orderItems).values(
    cart.map((line) => ({ orderNumber: order.number, slug: line.slug, qty: line.qty, night: line.night, priceCents: findDream(line.slug)!.price })),
  );
  // The feed stores Russian names as before; the manager phone shows names by slug in its own language.
  const view = describeCart(cart);
  await tx.insert(events).values([
    { orderNumber: order.number, type: "order_created", payload: { alias: owner.alias, items: view.items, total: view.total } },
    { orderNumber: order.number, type: "payment_passed", payload: { total: view.total } },
    ...(stockAfter
      ? cart
          .filter((line) => stockAfter(line.slug) <= LOW_STOCK)
          .map((line) => ({ type: "low_stock" as const, payload: { slug: line.slug, name: findDream(line.slug)!.name.ru, left: stockAfter(line.slug) } }))
      : []),
  ]);
  return { order, view, total };
}

/**
 * Places the order in one transaction: re-checks stock, writes the order and its items,
 * posts feed events and empties the cart. Either all of it happens or nothing.
 */
export async function placeOrder(session: Session) {
  const result = await db().transaction(async (tx) => {
    const cart = await loadCart(session.id, tx);
    if (cart.length === 0) return fail("cart_empty" as const);

    const stock = await sessionStock(session.id, tx);
    const short = cart.find((line) => line.qty > stock[line.slug]);
    if (short) return fail("not_enough_stock" as const, { slug: short.slug, available: stock[short.slug] });

    const qtyOf = (slug: DreamSlug) => cart.find((line) => line.slug === slug)?.qty ?? 0;
    const { order, total } = await recordOrder(
      tx,
      { sessionId: session.id, channel: session.channel, alias: session.alias, telegramChatId: session.telegramChatId },
      cart,
      (slug) => stock[slug] - qtyOf(slug),
    );
    await tx.delete(cartLines).where(eq(cartLines.sessionId, session.id));

    const items = describeCart(cart, session.lang).items;
    return ok({ number: order.number, status: order.status, total: formatUsd(total), items, createdAt: order.createdAt.toISOString() } satisfies OrderView);
  });
  if (result.ok) notifyBuyers([{ ...result.value, telegramChatId: session.telegramChatId, lang: session.lang }]);
  return result;
}

async function viewsOf(rows: (typeof orders.$inferSelect)[], lang: Lang): Promise<OrderView[]> {
  if (rows.length === 0) return [];
  const items = await db().select().from(orderItems).where(inArray(orderItems.orderNumber, rows.map((r) => r.number)));
  return rows.map((row) => ({
    number: row.number,
    status: row.status,
    total: formatUsd(cents(row.totalCents)),
    createdAt: row.createdAt.toISOString(),
    items: items
      .filter((item) => item.orderNumber === row.number)
      .map((item): CartItem => ({ slug: item.slug as DreamSlug, name: findDream(item.slug)?.name[lang] ?? item.slug, qty: item.qty, night: item.night, price: formatUsd(cents(item.priceCents)) })),
  }));
}

export async function listOrders(session: Pick<Session, "id" | "lang">): Promise<OrderView[]> {
  await advanceStaleOrders();
  return viewsOf(await db().select().from(orders).where(eq(orders.sessionId, session.id)).orderBy(desc(orders.number)), session.lang);
}

/** A buyer only ever sees their own orders: someone else's number answers "not found". */
export async function getOrder(session: Pick<Session, "id" | "lang">, number: number): Promise<OrderView | null> {
  await advanceStaleOrders();
  const rows = await db().select().from(orders).where(and(eq(orders.sessionId, session.id), eq(orders.number, number)));
  return (await viewsOf(rows, session.lang))[0] ?? null;
}

/**
 * Moves an order one step forward. Anyone can press the button in the shared manager feed,
 * so the domain rule (forward only, no skipping) is checked under a row lock.
 */
export async function advanceOrder(number: number, target: OrderStatus, by: "manager" | "auto") {
  const result = await db().transaction(async (tx) => {
    const [row] = await tx.select().from(orders).where(eq(orders.number, number)).for("update");
    if (!row) return fail("not_found" as const);
    const result = advance(row.status, target);
    if (!result.ok) return result;
    await tx.update(orders).set({ status: result.value, statusChangedAt: new Date() }).where(eq(orders.number, number));
    await tx.insert(events).values({ orderNumber: number, type: "status_changed", payload: { from: row.status, to: result.value, by } });
    // Only a Telegram buyer gets a message, in the language of their sandbox (Russian if it has expired).
    const [owner] = row.telegramChatId && row.sessionId ? await tx.select({ lang: sessions.lang }).from(sessions).where(eq(sessions.id, row.sessionId)) : [];
    return ok({ number, status: result.value, total: formatUsd(cents(row.totalCents)), telegramChatId: row.telegramChatId, lang: owner?.lang ?? "ru" });
  });
  if (result.ok) notifyBuyers([result.value]);
  return result;
}

/**
 * Orders nobody touched for a while move on by themselves. Run lazily whenever the feed or
 * an order is read, so the demo needs no scheduler; each order moves at most one step per call.
 */
export async function advanceStaleOrders(): Promise<void> {
  const cutoff = new Date(Date.now() - AUTO_ADVANCE_SECONDS * 1000);
  const stale = await db()
    .select({ number: orders.number, status: orders.status })
    .from(orders)
    .where(and(lt(orders.statusChangedAt, cutoff), sql`${orders.status} not in ('delivered', 'cancelled')`))
    .limit(20);
  for (const order of stale) {
    const next = nextStatus(order.status);
    if (next) await advanceOrder(order.number, next, "auto");
  }
}

/**
 * The assistant or the buyer asks for a human: a feed event every demo visitor sees, so it
 * carries a fixed topic and a cleaned one-line summary, never the buyer's raw words.
 * The summary is kept per language; `reason` stays the Russian one, as in older events.
 */
export async function callManager(session: Session, topic: ManagerTopic, summary: RequestSummary, orderNumber?: number) {
  await db()
    .insert(events)
    .values({ orderNumber: orderNumber ?? null, type: "manager_called", payload: requestPayload(session.alias, topic, summary) });
  return ok({ called: true });
}

export function requestPayload(alias: string, topic: ManagerTopic, summary: RequestSummary) {
  const reasons: RequestSummary = {};
  for (const lang of ["ru", "en"] as const) {
    const text = summary[lang];
    if (text) reasons[lang] = cleanSummary(text, lang);
  }
  return { alias, topic, reasons, ...(reasons.ru ? { reason: reasons.ru } : {}) };
}
