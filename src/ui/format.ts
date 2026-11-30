import { addDays, BOOKING_WINDOW_DAYS, today } from "@/domain/nights";
import type { OrderStatus } from "@/domain/order";
import type { ApiError } from "@/shared/contract";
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

export const STATUS_LABELS: Record<Lang, Record<OrderStatus, string>> = {
  ru: {
    new: "Оформлен",
    accepted: "Принят",
    assembling: "Собирается",
    delivering: "Ждёт ночи",
    delivered: "Доставлен",
    cancelled: "Отменён",
  },
  en: {
    new: "Placed",
    accepted: "Accepted",
    assembling: "In the workshop",
    delivering: "Waiting for the night",
    delivered: "Delivered",
    cancelled: "Cancelled",
  },
};

/** Russian labels, kept under the old name for the Russian screens and tests. */
export const STATUS_LABEL = STATUS_LABELS.ru;

const NIGHT_REASON: Record<Lang, Record<string, string>> = {
  ru: {
    whole_night_dream: "«Сон без будильника» занимает всю ночь — поставьте его на отдельную ночь.",
    too_many_dreams: "На одну ночь — не больше двух снов. Выберите другую ночь.",
    too_long: "На одну ночь — до 6 часов снов. Выберите другую ночь.",
  },
  en: {
    whole_night_dream: "“Sleep Without an Alarm” takes the whole night, so it needs a night of its own.",
    too_many_dreams: "A night fits two dreams at most. Pick another night.",
    too_long: "A night fits up to 6 hours of dreams. Pick another night.",
  },
};

const ERRORS: Record<Lang, Record<string, string>> = {
  ru: {
    sold_out: "Этот сон закончился.",
    qty_limit: "Не больше 5 штук одного сна в заказе.",
    night_conflict: "Эти сны не получится поставить на одну ночь.",
    bad_night: "Ночь можно выбрать на ближайшие 30 дней.",
    cart_empty: "Корзина пуста.",
    no_session: "Сессия устарела — обновите страницу.",
    default: "Что-то пошло не так. Попробуйте ещё раз.",
  },
  en: {
    sold_out: "This dream is sold out.",
    qty_limit: "You can order up to 5 of the same dream.",
    night_conflict: "These dreams can’t share one night.",
    bad_night: "You can pick a night within the next 30 days.",
    cart_empty: "Your cart is empty.",
    no_session: "Your session has expired. Please reload the page.",
    default: "Something went wrong. Please try again.",
  },
};

const onlyLeft = (n: number, lang: Lang) => (lang === "ru" ? `Осталось только ${n} шт.` : `Only ${n} left.`);

/** API error codes in human words. */
export function errorMessage(error: ApiError, lang: Lang = "ru"): string {
  const text = ERRORS[lang];
  switch (error.error) {
    case "not_enough_stock":
      return error.details?.available ? onlyLeft(Number(error.details.available), lang) : text.sold_out;
    case "night_conflict":
      return NIGHT_REASON[lang][String(error.details?.reason)] ?? text.night_conflict;
    case "qty_limit":
    case "bad_night":
    case "cart_empty":
    case "no_session":
      return text[error.error];
    default:
      return text.default;
  }
}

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
