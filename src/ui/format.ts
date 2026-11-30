import { addDays, BOOKING_WINDOW_DAYS, today } from "@/domain/nights";
import type { Lang } from "@/shared/lang";

/** Dates in the buyer's language: «пт, 28 ноября» and «Fri, Nov 28». The shop's own clock is UTC. */
const LOCALE: Record<Lang, string> = { ru: "ru", en: "en-US" };

const formats = (lang: Lang) => ({
  day: new Intl.DateTimeFormat(LOCALE[lang], lang === "ru" ? { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" } : { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }),
  weekday: new Intl.DateTimeFormat(LOCALE[lang], { weekday: "short", timeZone: "UTC" }),
  dayMonth: new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" }),
});
const FORMAT = { ru: formats("ru"), en: formats("en") };

const RELATIVE: Record<Lang, { today: string; tomorrow: string }> = {
  ru: { today: "Сегодня", tomorrow: "Завтра" },
  en: { today: "Tonight", tomorrow: "Tomorrow" },
};

const relativeDay = (night: string, lang: Lang): string | null => {
  const first = today();
  if (night === first) return RELATIVE[lang].today;
  if (night === addDays(first, 1)) return RELATIVE[lang].tomorrow;
  return null;
};

/** «Сегодня», «Завтра», «пт, 28 ноября» · «Tonight», «Tomorrow», «Fri, Nov 28». */
export function nightLabel(night: string, lang: Lang = "ru"): string {
  return relativeDay(night, lang) ?? FORMAT[lang].day.format(new Date(`${night}T00:00:00Z`));
}

/**
 * The night inside a sentence: «в корзине на завтра», «in your cart for tomorrow», «for Fri, Nov 28».
 * Russian lowercases the whole label; English keeps month and weekday names capitalised.
 */
export function nightInSentence(night: string, lang: Lang = "ru"): string {
  const label = nightLabel(night, lang);
  if (lang === "ru") return label.toLowerCase();
  return relativeDay(night, lang) ? label.toLowerCase() : label;
}

/** Two lines for the night strip: «Сегодня» / «26 нояб.», «пт» / «28 нояб.» · «Tonight» / «Nov 26», «Fri» / «Nov 28». */
export function nightParts(night: string, lang: Lang = "ru"): { day: string; date: string } {
  const date = new Date(`${night}T00:00:00Z`);
  return { day: relativeDay(night, lang) ?? FORMAT[lang].weekday.format(date), date: FORMAT[lang].dayMonth.format(date) };
}

/** Compact label for night dropdowns: «Сегодня», «Завтра», «пт, 28 нояб.» · «Tonight», «Fri, Nov 28». */
export function shortNightLabel(night: string, lang: Lang = "ru"): string {
  const { day, date } = nightParts(night, lang);
  return relativeDay(night, lang) ? day : `${day}, ${date}`;
}

export const bookableNights = (): string[] => Array.from({ length: BOOKING_WINDOW_DAYS + 1 }, (_, i) => addDays(today(), i));

/** Russian plural: plural(3, ["сон", "сна", "снов"]) → «сна». */
export function plural(n: number, [one, few, many]: readonly [string, string, string]): string {
  const tens = n % 100;
  const units = n % 10;
  if (tens >= 11 && tens <= 14) return many;
  if (units === 1) return one;
  return units >= 2 && units <= 4 ? few : many;
}

/** English plural: pluralEn(2, ["dream", "dreams"]) → «dreams». */
export const pluralEn = (n: number, [one, many]: readonly [string, string]): string => (n === 1 ? one : many);

const UNITS: Record<Lang, { h: string; min: string }> = { ru: { h: "ч", min: "мин" }, en: { h: "hr", min: "min" } };

export const minutesLabel = (minutes: number, lang: Lang = "ru"): string => {
  const { h, min } = UNITS[lang];
  return minutes >= 60 ? `${Math.floor(minutes / 60)} ${h}${minutes % 60 ? ` ${minutes % 60} ${min}` : ""}` : `${minutes} ${min}`;
};


const NB = " ";
const SHORT_WORDS: Record<Lang, RegExp> = {
  ru: /(^|[\s(«—])(в|во|с|со|и|а|к|о|у|я|не|но|на|по|за|до|из|от|для|без|под|при|что|как|или) /giu,
  en: /(^|[\s(“—])(a|an|the|to|of|in|on|at|by|for|and|or|no|I|AI) /gu,
};

/**
 * Site typography rules: short words and numbers do not hang at the end of a line,
 * a dash never starts one. The same rules as the portfolio site's typographer.
 */
export const typo = (text: string, lang: Lang = "ru"): string =>
  text
    .replace(SHORT_WORDS[lang], `$1$2${NB}`)
    .replace(SHORT_WORDS[lang], `$1$2${NB}`)
    .replace(/(\d) (?=\p{L})/gu, `$1${NB}`)
    .replace(/ —/g, `${NB}—`);
