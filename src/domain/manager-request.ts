import type { Lang } from "@/shared/lang";

/**
 * A call for a human in the shared manager feed. Every visitor of the demo sees the feed,
 * so the request carries a fixed topic and a short neutral summary with contacts stripped.
 */
export const MANAGER_TOPICS = ["question", "cancel", "reschedule", "certificate", "complaint", "other"] as const;
export type ManagerTopic = (typeof MANAGER_TOPICS)[number];

export const TOPIC_LABELS: Record<Lang, Record<ManagerTopic, string>> = {
  ru: {
    question: "вопрос",
    cancel: "отмена заказа",
    reschedule: "перенос ночи",
    certificate: "подарочный сертификат",
    complaint: "претензия",
    other: "другое",
  },
  en: {
    question: "question",
    cancel: "cancellation",
    reschedule: "change of night",
    certificate: "gift card",
    complaint: "complaint",
    other: "other",
  },
};

export const TOPIC_LABEL = TOPIC_LABELS.ru;

/**
 * The summary of a request in each language it was written in. Sonya writes in the buyer's
 * language; the shop's own requests (certificates, background activity) carry both.
 */
export type RequestSummary = Partial<Record<Lang, string>>;

/**
 * What the feed shows when a request has no summary in the viewer's language: a neutral line
 * built from the topic, so a Russian request never shows up untranslated in the English feed.
 */
const TOPIC_LINE: Record<Lang, Record<ManagerTopic, (order: string) => string>> = {
  ru: {
    question: () => "Вопрос, которого нет в базе знаний",
    cancel: (order) => `Хочет отменить заказ${order}`,
    reschedule: (order) => `Хочет перенести ночь заказа${order}`,
    certificate: () => "Просит подарочный сертификат",
    complaint: (order) => `Претензия к заказу${order}`,
    other: () => "Просьба к менеджеру",
  },
  en: {
    question: () => "A question the knowledge base doesn’t cover",
    cancel: (order) => `Wants to cancel an order${order}`,
    reschedule: (order) => `Wants to move an order${order} to another night`,
    certificate: () => "Asks for a gift card",
    complaint: (order) => `Has a complaint about an order${order}`,
    other: () => "Has a request for the manager",
  },
};

export function topicLine(topic: ManagerTopic, lang: Lang, orderNumber: number | null): string {
  const order = orderNumber ? (lang === "ru" ? ` №${orderNumber}` : ` (#${orderNumber})`) : "";
  return TOPIC_LINE[lang][topic](order);
}

/** Longest summary shown in the feed. */
export const SUMMARY_MAX = 160;

const URL = /\b(?:https?:\/\/|www\.)\S+/gi;
const EMAIL = /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g;
/** Seven or more digits, possibly split by spaces, dashes or brackets: phones, cards, documents. */
const LONG_NUMBER = /\+?\d[\d\s()-]{5,}\d/g;
const HANDLE = /(^|\s)@\w{3,}/g;

/**
 * The summary as the feed shows it: no links, e-mails, long numbers or @handles, one line,
 * cut to SUMMARY_MAX on a word boundary. Order numbers (4 digits) stay.
 */
const MASK: Record<Lang, { link: string; email: string; number: string; contact: string }> = {
  ru: { link: "[ссылка]", email: "[почта]", number: "[номер]", contact: "[контакт]" },
  en: { link: "[link]", email: "[email]", number: "[number]", contact: "[contact]" },
};

export function cleanSummary(text: string, lang: Lang = "ru"): string {
  const mask = MASK[lang];
  const clean = text
    .replace(URL, mask.link)
    .replace(EMAIL, mask.email)
    .replace(LONG_NUMBER, mask.number)
    .replace(HANDLE, `$1${mask.contact}`)
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= SUMMARY_MAX) return clean;
  const cut = clean.slice(0, SUMMARY_MAX - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length).trim()}…`;
}
