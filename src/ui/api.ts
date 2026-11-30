import type { OrderStatus } from "@/domain/order";
import type { Lang } from "@/shared/lang";
import type { ApiError, CartView, CatalogItem, ChatLine, ChatReply, FeedEvent, ManagerStats, OrderView } from "@/shared/contract";

/** Typed client for the shop API. Errors come back as values, not exceptions: the UI shows them. */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/**
 * Each language has its own sandbox on the site: the Russian and the English case pages embed
 * the same origin, so they share localStorage. The Russian key keeps its original name.
 * The page sets the language once (`setApiLang`) before the first request; a document only
 * ever shows one language.
 */
let lang: Lang = "ru";
export const setApiLang = (next: Lang) => {
  lang = next;
};
const sessionKey = () => (lang === "ru" ? "dream-shop:session" : `dream-shop:session:${lang}`);

export const storedSession = (): string | null => (typeof window === "undefined" ? null : localStorage.getItem(sessionKey()));
export const storeSession = (id: string) => localStorage.setItem(sessionKey(), id);
export const forgetSession = () => localStorage.removeItem(sessionKey());

async function request<T>(method: string, url: string, body?: unknown): Promise<ApiResult<T>> {
  const session = storedSession();
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { "content-type": "application/json", ...(session ? { "x-session-id": session } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // Offline or the connection dropped: a value like any other error, so the screen can say so.
    return { ok: false, error: { error: "network" } };
  }
  const data = await res.json().catch(() => ({ error: "network" }));
  return res.ok ? { ok: true, data: data as T } : { ok: false, error: data as ApiError };
}

export const api = {
  /** With Telegram launch data the server returns this chat's session instead of a new one. */
  createSession: (initData?: string) => request<{ id: string; alias: string; lang: Lang }>("POST", "/api/session", { lang, initData }),
  catalog: () => request<CatalogItem[]>("GET", "/api/catalog"),
  cart: () => request<CartView>("GET", "/api/cart"),
  addToCart: (slug: string, qty: number, night: string) => request<CartView>("POST", "/api/cart", { slug, qty, night }),
  updateCart: (slug: string, qty: number, night?: string) => request<CartView>("PATCH", "/api/cart", { slug, qty, night }),
  clearCart: () => request<CartView>("DELETE", "/api/cart"),
  orders: () => request<OrderView[]>("GET", "/api/orders"),
  placeOrder: () => request<OrderView>("POST", "/api/orders"),
  feed: (after = 0) => request<FeedEvent[]>("GET", `/api/feed${after ? `?after=${after}` : ""}`),
  managerStats: () => request<ManagerStats>("GET", "/api/manager/stats"),
  advanceOrder: (number: number, status: OrderStatus) => request<{ number: number; status: OrderStatus }>("POST", `/api/manager/orders/${number}`, { status }),
  chat: () => request<ChatLine[]>("GET", "/api/chat"),
  sendChat: (text: string) => request<ChatReply>("POST", "/api/chat", { text }),
  requestCertificate: (amountCents: number) => request<{ called: true }>("POST", "/api/certificates", { amountCents }),
};
