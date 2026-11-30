"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ApiError, CartView, CatalogItem } from "@/shared/contract";
import { localePath, routeOf, type Lang } from "@/shared/lang";
import { api, forgetSession, setApiLang, storedSession, storeSession, type ApiResult } from "./api";
import { loadTelegram, telegramInitData } from "./telegram";

interface Shop {
  ready: boolean;
  catalog: CatalogItem[];
  cart: CartView;
  cartCount: number;
  /** Runs a cart change and refreshes cart and stock; returns the API error, if any, for the UI to show. */
  changeCart: (action: () => Promise<ApiResult<CartView>>) => Promise<ApiError | null>;
  refresh: () => Promise<void>;
}

const EMPTY_CART: CartView = { items: [], total: "$0.00" };
const ShopContext = createContext<Shop | null>(null);

/**
 * One buyer session for the whole mini app. Inside Telegram the server hands out the session of
 * this chat on every launch (shared with the bot chat); on the site it lives in localStorage for a day.
 * Returns the language of a Telegram session, which may differ from the route the app was opened at.
 */
async function ensureSession(): Promise<Lang | null> {
  await loadTelegram();
  const initData = telegramInitData();
  if (initData) {
    const session = await api.createSession(initData);
    if (!session.ok) return null;
    storeSession(session.data.id);
    return session.data.lang;
  }
  if (storedSession()) {
    const check = await api.cart();
    if (check.ok) return null;
    forgetSession();
  }
  const created = await api.createSession();
  if (created.ok) storeSession(created.data.id);
  return null;
}

/**
 * The bot's menu button opens the Russian address for everyone; a Telegram buyer with an English
 * session is moved to the English shop. Launch data survives the reload (the SDK keeps a copy).
 */
function switchLanguage(to: Lang): void {
  const { pathname, search, hash } = window.location;
  window.location.replace(localePath(to, routeOf(pathname)) + search + hash);
}

export function ShopProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  // Before any child effect sends a request: children's effects run before this component's.
  setApiLang(lang);
  const [ready, setReady] = useState(false);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [cart, setCart] = useState<CartView>(EMPTY_CART);

  const refresh = useCallback(async () => {
    const [nextCatalog, nextCart] = await Promise.all([api.catalog(), api.cart()]);
    if (nextCatalog.ok) setCatalog(nextCatalog.data);
    if (nextCart.ok) setCart(nextCart.data);
  }, []);

  useEffect(() => {
    ensureSession()
      .then((sessionLang) => {
        if (sessionLang && sessionLang !== lang) return switchLanguage(sessionLang);
        return refresh().finally(() => setReady(true));
      })
      .catch(() => setReady(true));
  }, [lang, refresh]);

  const changeCart = useCallback(
    async (action: () => Promise<ApiResult<CartView>>) => {
      const result = await action();
      if (!result.ok) return result.error;
      setCart(result.data);
      const nextCatalog = await api.catalog();
      if (nextCatalog.ok) setCatalog(nextCatalog.data);
      return null;
    },
    [],
  );

  const value = useMemo<Shop>(
    () => ({ ready, catalog, cart, cartCount: cart.items.reduce((n, item) => n + item.qty, 0), changeCart, refresh }),
    [ready, catalog, cart, changeCart, refresh],
  );
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside <ShopProvider>");
  return shop;
}
