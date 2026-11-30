/**
 * The shop speaks Russian and English. Russian is the original; English is a full adaptation
 * for a foreign buyer, not a word-for-word translation. A buyer's sandbox has one language.
 */
export const LANGS = ["ru", "en"] as const;
export type Lang = (typeof LANGS)[number];

export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

/**
 * Telegram passes the user's interface language (IETF tag, e.g. «ru», «en-GB», «de»).
 * Russian speakers get the Russian shop, everyone else the English one.
 */
export const langFromTelegram = (languageCode: string | undefined): Lang => (languageCode === undefined || languageCode.startsWith("ru") ? "ru" : "en");

/** Shop routes: Russian at /app and /manager, English under /en. */
export const localePath = (lang: Lang, path: string): string => (lang === "en" ? `/en${path}` : path);

/** The route without its language prefix: «/en/app/cart» → «/app/cart». */
export const routeOf = (pathname: string): string => pathname.replace(/^\/en(?=\/|$)/, "") || "/";
