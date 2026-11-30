"use client";

import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";
import { localePath, type Lang } from "@/shared/lang";
import { CONTENT, type ShopContent } from "./content";
import { TEXT, type ShopText } from "./text";

/**
 * The language of the mini app comes from its route (/app or /en/app), so the server renders
 * the right text from the first byte and client navigation keeps it. Shop links go through
 * `useHref`, which adds the /en prefix.
 */
const LangContext = createContext<Lang>("ru");

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  // The root layout is shared by both languages; screen readers need the page language.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = (): Lang => useContext(LangContext);
export const useText = (): ShopText => TEXT[useLang()];
export const useContent = (): ShopContent => CONTENT[useLang()];

/** «/app/cart» → «/en/app/cart» in the English shop. */
export function useHref(): (path: string) => string {
  const lang = useLang();
  return useCallback((path: string) => localePath(lang, path), [lang]);
}
