"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findDream } from "@/domain/catalog";
import { cleanSummary, MANAGER_TOPICS, TOPIC_LABELS, topicLine, type ManagerTopic, type RequestSummary } from "@/domain/manager-request";
import { nextStatus, type OrderStatus } from "@/domain/order";
import type { FeedEvent, ManagerStats } from "@/shared/contract";
import type { Lang } from "@/shared/lang";
import { api, setApiLang } from "@/ui/api";
import styles from "./manager.module.css";
import { scrollToEnd } from "@/ui/scroll-to-end";

/** The phone polls for new events: cheaper and simpler than a socket for a demo. */
const POLL_MS = 2000;
const STATS_EVERY = 5;

interface ManagerText {
  locale: string;
  /** What the manager's button does at each status. Delivery to «delivered» happens at night, by itself. */
  action: Partial<Record<OrderStatus, string>>;
  status: Record<OrderStatus, string>;
  today: string;
  chats: string;
  title: string;
  subtitle: (stats: ManagerStats | null) => string;
  noOrders: string;
  notificationsOnly: string;
  yourOrder: string;
  yourRequest: string;
  newOrder: (n: number) => string;
  buyer: string;
  /** Buyers are stored as «Покупатель 12»; the English feed shows «Buyer 12». */
  alias: (alias: string) => string;
  item: (name: string, qty: number, night: string) => string;
  paid: (total: string) => string;
  demo: string;
  statusLine: (status: string) => string;
  lowStock: string;
  left: (name: string, left: string) => string;
  asksManager: (alias: string) => string;
  topic: (label: string) => string;
  noSummary: string;
}

const TEXT: Record<Lang, ManagerText> = {
  ru: {
    locale: "ru",
    action: { new: "Принять", accepted: "Собрать", assembling: "Передать на доставку" },
    status: { new: "новый", accepted: "принят", assembling: "собирается", delivering: "ждёт ночи", delivered: "доставлен", cancelled: "отменён" },
    today: "Сегодня",
    chats: "Чаты",
    title: "Менеджер · Dream Shop",
    subtitle: (stats) => (stats ? `бот · сегодня ${stats.ordersToday} заказов на ${stats.totalToday}` : "бот"),
    noOrders: "Заказов пока нет — оформите первый в магазине слева",
    notificationsOnly: "Только уведомления",
    yourOrder: "Ваш заказ",
    yourRequest: "Ваш запрос",
    newOrder: (n) => `Новый заказ №${n}`,
    buyer: "Покупатель",
    alias: (alias) => alias,
    item: (name, qty, night) => `«${name}» × ${qty} · ночь ${night}`,
    paid: (total) => `Итого ${total} · оплата прошла `,
    demo: "(демо)",
    statusLine: (status) => `Статус: ${status}`,
    lowStock: "Мало на складе",
    left: (name, left) => `«${name}» — осталось ${left}`,
    asksManager: (alias) => `${alias} просит менеджера`,
    topic: (label) => `Тема: ${label}`,
    noSummary: "Соня передала вопрос, который не смогла решить сама.",
  },
  en: {
    locale: "en-US",
    action: { new: "Accept", accepted: "Prepare", assembling: "Send for delivery" },
    status: { new: "new", accepted: "accepted", assembling: "in the workshop", delivering: "waiting for the night", delivered: "delivered", cancelled: "cancelled" },
    today: "Today",
    chats: "Chats",
    title: "Manager · Dream Shop",
    subtitle: (stats) => (stats ? `bot · today ${stats.ordersToday} ${stats.ordersToday === 1 ? "order" : "orders"}, ${stats.totalToday}` : "bot"),
    noOrders: "No orders yet. Place the first one in the shop on the left",
    notificationsOnly: "Notifications only",
    yourOrder: "Your order",
    yourRequest: "Your request",
    newOrder: (n) => `New order #${n}`,
    buyer: "Buyer",
    alias: (alias) => alias.replace(/^Покупатель(?=\s|$)/, "Buyer"),
    item: (name, qty, night) => `“${name}” × ${qty} · night of ${night}`,
    paid: (total) => `Total ${total} · payment received `,
    demo: "(demo)",
    statusLine: (status) => `Status: ${status}`,
    lowStock: "Low stock",
    left: (name, left) => `“${name}”: ${left} left`,
    asksManager: (alias) => `${alias} asks for a manager`,
    topic: (label) => `Topic: ${label}`,
    noSummary: "Sonya passed on a question she couldn’t solve herself.",
  },
};

/** Messages the bot shows; status changes and payments update the order message instead of adding new ones. */
const SHOWN: FeedEvent["type"][] = ["order_created", "low_stock", "manager_called"];

const formats = (lang: Lang) => ({
  time: new Intl.DateTimeFormat(TEXT[lang].locale, { hour: "2-digit", minute: "2-digit" }),
  day: new Intl.DateTimeFormat(TEXT[lang].locale, lang === "ru" ? { day: "numeric", month: "long" } : { month: "long", day: "numeric" }),
  night: new Intl.DateTimeFormat(TEXT[lang].locale, { day: "numeric", month: "numeric", timeZone: "UTC" }),
});
const FORMAT = { ru: formats("ru"), en: formats("en") };

function dayLabel(iso: string, lang: Lang): string {
  const date = new Date(iso);
  const today = new Date();
  return date.toDateString() === today.toDateString() ? TEXT[lang].today : FORMAT[lang].day.format(date);
}

interface Item {
  slug?: string;
  name: string;
  qty: number;
  night: string;
}

/** A dream's name in the viewer's language; the feed stores the slug next to the Russian name. */
const dreamName = (slug: unknown, stored: unknown, lang: Lang): string => (typeof slug === "string" && findDream(slug)?.name[lang]) || String(stored ?? "");

/**
 * The summary of a request in the viewer's language. Older events keep only a Russian `reason`;
 * a request written in another language shows a neutral line built from its topic.
 */
function requestText(p: Record<string, unknown>, topic: ManagerTopic | undefined, orderNumber: number | null, lang: Lang): string {
  const reasons = (p.reasons as RequestSummary | undefined) ?? (typeof p.reason === "string" ? { ru: p.reason } : {});
  const own = reasons[lang];
  if (own) return cleanSummary(own, lang);
  if (topic) return topicLine(topic, lang, orderNumber);
  return TEXT[lang].noSummary;
}

/**
 * The service bot chat. Every visitor of the demo sees the same feed; the visitor's own orders
 * are marked «Ваш заказ». Buttons move an order one step forward for everyone.
 * Russian at /manager, English at /en/manager: the same feed in the viewer's language.
 */
export function ManagerChat({ lang }: { lang: Lang }) {
  // «Ваш заказ» is matched by the session of the shop phone in the same language.
  setApiLang(lang);
  const t = TEXT[lang];
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [statuses, setStatuses] = useState<Record<number, OrderStatus>>({});
  const [stats, setStats] = useState<ManagerStats | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const lastId = useRef(0);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const absorb = useCallback((fresh: FeedEvent[]) => {
    if (fresh.length === 0) return;
    const oldestFirst = [...fresh].sort((a, b) => a.id - b.id);
    lastId.current = Math.max(lastId.current, oldestFirst[oldestFirst.length - 1].id);
    setStatuses((prev) => {
      const next = { ...prev };
      for (const e of oldestFirst) if (e.orderNumber && e.orderStatus) next[e.orderNumber] = e.orderStatus;
      return next;
    });
    setEvents((prev) => [...prev, ...oldestFirst.filter((e) => SHOWN.includes(e.type) && !prev.some((p) => p.id === e.id))]);
  }, []);

  useEffect(() => {
    let alive = true;
    let tick = 0;
    const load = async () => {
      const result = await api.feed(lastId.current);
      if (!alive) return;
      if (result.ok) absorb(result.data);
      setLoaded(true);
      if (tick++ % STATS_EVERY === 0) {
        const s = await api.managerStats();
        if (alive && s.ok) setStats(s.data);
      }
    };
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [absorb]);

  useEffect(() => {
    scrollToEnd(end.current, loaded);
  }, [events.length, loaded]);

  async function press(number: number, status: OrderStatus) {
    const target = nextStatus(status);
    if (!target) return;
    setBusy(number);
    setStatuses((prev) => ({ ...prev, [number]: target }));
    const result = await api.advanceOrder(number, target);
    // Someone else may have pressed first: the next poll brings the real status.
    if (!result.ok) setStatuses((prev) => ({ ...prev, [number]: status }));
    setBusy(null);
  }

  const days = useMemo(() => {
    const groups: { day: string; items: FeedEvent[] }[] = [];
    for (const e of events) {
      const day = dayLabel(e.createdAt, lang);
      if (groups.at(-1)?.day !== day) groups.push({ day, items: [] });
      groups.at(-1)!.items.push(e);
    }
    return groups;
  }, [events, lang]);

  return (
    <div className={`tg ${styles.tg}`}>
      <header className={styles.header}>
        <span className={styles.back} aria-hidden>
          <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 2 2 10l8 8" />
          </svg>
          {t.chats}
        </span>
        <div className={styles.title}>
          <b>{t.title}</b>
          <span>{t.subtitle(stats)}</span>
        </div>
        <span className={styles.avatar} aria-hidden>
          DS
        </span>
      </header>

      <main className={styles.chat} aria-live="polite" aria-busy={!loaded}>
        {loaded && events.length === 0 && <p className={styles.service}>{t.noOrders}</p>}
        {days.map((group) => (
          <section key={group.day} className={styles.day}>
            <p className={styles.service}>{group.day}</p>
            {group.items.map((e) => (
              <Message key={e.id} lang={lang} event={e} status={e.orderNumber ? statuses[e.orderNumber] : undefined} busy={busy === e.orderNumber} onPress={press} />
            ))}
          </section>
        ))}
        <div ref={end} />
      </main>

      <footer className={styles.composer}>
        <span className={styles.attach} aria-hidden>
          +
        </span>
        <span className={styles.input}>{t.notificationsOnly}</span>
      </footer>
    </div>
  );
}

function Message({
  lang,
  event,
  status,
  busy,
  onPress,
}: {
  lang: Lang;
  event: FeedEvent;
  status?: OrderStatus;
  busy: boolean;
  onPress: (number: number, status: OrderStatus) => void;
}) {
  const t = TEXT[lang];
  const time = FORMAT[lang].time.format(new Date(event.createdAt));
  const p = event.payload;
  const alias = t.alias(String(p.alias ?? t.buyer));

  if (event.type === "order_created" && event.orderNumber) {
    const items = (p.items as Item[] | undefined) ?? [];
    const action = status ? t.action[status] : undefined;
    return (
      <div className={styles.message} data-mine={event.mine || undefined}>
        <div className={styles.bubble}>
          {event.mine && <span className={styles.mine}>{t.yourOrder}</span>}
          <b>{t.newOrder(event.orderNumber)}</b>
          <span>{alias}</span>
          {items.map((item) => (
            <span key={item.slug ?? item.name}>{t.item(dreamName(item.slug, item.name, lang), item.qty, FORMAT[lang].night.format(new Date(`${item.night}T00:00:00Z`)))}</span>
          ))}
          <span>
            {t.paid(String(p.total ?? ""))}
            <i>{t.demo}</i>
          </span>
          {status && <span className={styles.status}>{t.statusLine(t.status[status])}</span>}
          <time>{time}</time>
        </div>
        {action && status && (
          <button type="button" className={styles.button} disabled={busy} onClick={() => onPress(event.orderNumber!, status)}>
            {action}
          </button>
        )}
      </div>
    );
  }

  if (event.type === "low_stock") {
    return (
      <div className={styles.message}>
        <div className={styles.bubble}>
          <b>{t.lowStock}</b>
          <span>{t.left(dreamName(p.slug, p.name, lang), String(p.left))}</span>
          <time>{time}</time>
        </div>
      </div>
    );
  }

  // A neutral one-line summary with a fixed topic, cleaned on the server; cleaned again here
  // for requests stored before topics existed.
  const topic = MANAGER_TOPICS.find((x) => x === p.topic);
  return (
    <div className={styles.message} data-mine={event.mine || undefined}>
      <div className={styles.bubble}>
        {event.mine && <span className={styles.mine}>{t.yourRequest}</span>}
        <b>{t.asksManager(alias)}</b>
        {topic && <span className={styles.topic}>{t.topic(TOPIC_LABELS[lang][topic])}</span>}
        <span>{requestText(p, topic, event.orderNumber, lang)}</span>
        <time>{time}</time>
      </div>
    </div>
  );
}
