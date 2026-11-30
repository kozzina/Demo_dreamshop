/**
 * Shapes of the API responses, shared by the route handlers and the mini app.
 * Type-only: nothing here runs, so it is safe to import on both sides.
 */
import type { AgeRating, DreamSlug } from "@/domain/catalog";
import type { ManagerTopic, RequestSummary } from "@/domain/manager-request";
import type { OrderStatus } from "@/domain/order";
import type { Lang } from "./lang";

export interface CatalogItem {
  slug: DreamSlug;
  name: { ru: string; en: string };
  genre: { ru: string; en: string };
  minutes: number;
  age: AgeRating;
  price: string;
  inStock: number;
  wholeNight: boolean;
  cover: string;
}

/** Static texts of a dream from the knowledge base: server pages pass them to list cards. */
export interface DreamBlurb {
  teaser: string;
  mood: string[];
}

export interface CartItem {
  slug: DreamSlug;
  name: string;
  qty: number;
  night: string;
  price: string;
}

export interface CartView {
  items: CartItem[];
  total: string;
}

export interface OrderView {
  number: number;
  status: OrderStatus;
  total: string;
  items: CartItem[];
  createdAt: string;
}

export interface ManagerStats {
  ordersToday: number;
  totalToday: string;
}

/** A dream's name in both languages: the shared feed shows it in the viewer's one. */
export type LocalizedName = Record<Lang, string>;

export interface FeedItem {
  name: LocalizedName;
  qty: number;
  night: string;
}

interface FeedEventBase {
  id: number;
  orderNumber: number | null;
  /** Current status of the event's order, so old messages show where the order is now. */
  orderStatus: OrderStatus | null;
  /** The viewer's own order or request: shown as «Ваш заказ». */
  mine: boolean;
  createdAt: string;
}

/**
 * An event of the shared manager feed, newest first from the API. The server reads the stored
 * events (server/shop/feed-event.ts) and sends them ready to show; buyers are numbers, not names.
 */
export type FeedEvent = FeedEventBase &
  (
    | { type: "order_created"; orderNumber: number; buyer: number | null; items: FeedItem[]; total: string }
    | { type: "low_stock"; dream: LocalizedName; left: number }
    | { type: "manager_called"; buyer: number | null; topic: ManagerTopic | null; summary: RequestSummary }
    | { type: "status_changed" }
    | { type: "payment_passed" }
  );

/** One visible line of the chat with the assistant. */
export interface ChatLine {
  role: "buyer" | "assistant";
  text: string;
}

export interface ChatReply {
  /** One or two messages, as a person would send them. */
  messages: string[];
  /** Tool calls behind the answer, for the «под капотом» view on the site. */
  trace: string[];
  /** The cart or orders changed. */
  changed: boolean;
}

export interface ApiError {
  error: string;
  details?: Record<string, unknown>;
}
