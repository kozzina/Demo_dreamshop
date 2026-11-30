import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { CATALOG, findDream, type Dream } from "@/domain/catalog";
import { MANAGER_TOPICS } from "@/domain/manager-request";
import { formatUsd } from "@/domain/money";
import { addDays, today } from "@/domain/nights";
import { dreamDetails } from "../knowledge";
import { addToCart, clearCart, getCart, sessionStock, updateCartLine } from "../shop/cart";
import { callManager } from "../shop/manager-requests";
import { getOrder, listOrders, placeOrder } from "../shop/orders";
import type { Lang } from "@/shared/lang";
import type { Session } from "../shop/sessions";

/**
 * Sonya's tools. The model only asks; every call runs through the same server functions as the
 * mini app, on this buyer's sandbox, with the same rules. Inputs are validated here, not trusted.
 */
/** Tool descriptions in the language of the prompt: the model reads them next to its instructions. */
const DESCRIPTIONS = {
  ru: {
    slug: "slug сна из каталога, например forest-cabin",
    night: "Ночь доставки: today, tomorrow или YYYY-MM-DD",
    search_products: "Подбор снов по описанию, настроению, поводу. Возвращает сны с ценой, наличием, возрастом и длительностью.",
    get_product: "Всё о сне: цена, остаток, возраст, длительность.",
    add_to_cart: "Положить сон в корзину. Если ночь не указана — ближайшая.",
    update_cart: "Изменить сон в корзине: количество (qty = 0 убирает его) и/или ночь.",
    clear_cart: "Очистить корзину целиком.",
    get_cart: "Корзина и сумма.",
    place_order: "Оформить заказ из корзины. Только по явной просьбе покупателя.",
    get_my_orders: "Заказы этого покупателя: номера, статусы, суммы.",
    get_order_status: "Статус заказа покупателя по номеру. Чужие заказы не находятся.",
    call_manager: "Позвать живого менеджера: претензия, отмена, перенос ночи, подарочный сертификат, вопрос вне базы знаний. Заявку видит менеджер в общей ленте демо.",
    topic: "Тема заявки",
    summary: "Одно нейтральное предложение для менеджера: что хочет покупатель, с номером заказа или номиналом, если есть. Без имён, контактов, цитат и оценок.",
  },
  en: {
    slug: "slug of a catalog dream, e.g. forest-cabin",
    night: "Delivery night: today, tomorrow or YYYY-MM-DD",
    search_products: "Find dreams by description, mood or occasion. Returns dreams with price, stock, age and length.",
    get_product: "Everything about a dream: price, stock, age, length.",
    add_to_cart: "Add a dream to the cart. If no night is given, the nearest one.",
    update_cart: "Change a dream in the cart: quantity (qty = 0 removes it) and/or night.",
    clear_cart: "Empty the whole cart.",
    get_cart: "The cart and its total.",
    place_order: "Place an order from the cart. Only when the buyer explicitly asks.",
    get_my_orders: "This buyer's orders: numbers, statuses, totals.",
    get_order_status: "The status of the buyer's order by number. Other people's orders are not found.",
    call_manager: "Get a human manager: a complaint, a cancellation, a change of night, a gift card, a question outside the knowledge base. The manager sees the request in the demo's shared feed.",
    topic: "Request topic",
    summary: "One neutral sentence in English for the manager: what the buyer wants, with the order number or the gift card amount if any. No names, contacts, quotes or judgments.",
  },
} satisfies Record<Lang, Record<string, string>>;

function tools(lang: Lang): Anthropic.Tool[] {
  const d = DESCRIPTIONS[lang];
  const slug = { type: "string", description: d.slug } as const;
  const night = { type: "string", description: d.night } as const;
  const none = { type: "object", properties: {}, additionalProperties: false } as const;
  return [
    { name: "search_products", description: d.search_products, input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"], additionalProperties: false } },
    { name: "get_product", description: d.get_product, input_schema: { type: "object", properties: { slug }, required: ["slug"], additionalProperties: false } },
    { name: "add_to_cart", description: d.add_to_cart, input_schema: { type: "object", properties: { slug, qty: { type: "integer", minimum: 1 }, night }, required: ["slug", "qty"], additionalProperties: false } },
    { name: "update_cart", description: d.update_cart, input_schema: { type: "object", properties: { slug, qty: { type: "integer", minimum: 0 }, night }, required: ["slug", "qty"], additionalProperties: false } },
    { name: "clear_cart", description: d.clear_cart, input_schema: none },
    { name: "get_cart", description: d.get_cart, input_schema: none },
    { name: "place_order", description: d.place_order, input_schema: none },
    { name: "get_my_orders", description: d.get_my_orders, input_schema: none },
    { name: "get_order_status", description: d.get_order_status, input_schema: { type: "object", properties: { number: { type: "integer" } }, required: ["number"], additionalProperties: false } },
    {
      name: "call_manager",
      description: d.call_manager,
      input_schema: {
        type: "object",
        properties: {
          topic: { type: "string", enum: [...MANAGER_TOPICS], description: d.topic },
          summary: { type: "string", description: d.summary },
          order_number: { type: "integer" },
        },
        required: ["topic", "summary"],
        additionalProperties: false,
      },
    },
  ];
}

export const TOOLS: Record<Lang, Anthropic.Tool[]> = { ru: tools("ru"), en: tools("en") };

const Slug = z.object({ slug: z.string() });
const Line = z.object({ slug: z.string(), qty: z.number().int(), night: z.string().optional() });
const Query = z.object({ query: z.string().max(300) });
const Number_ = z.object({ number: z.number().int() });
const Manager = z.object({ topic: z.enum(MANAGER_TOPICS), summary: z.string().min(1).max(500), order_number: z.number().int().optional() });

/** «today», «tomorrow» or a date; anything else goes to the server as is and fails its check. */
function toNight(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  if (v === "today" || v === "сегодня") return today();
  if (v === "tomorrow" || v === "завтра") return addDays(today(), 1);
  return v;
}

function dreamCard(dream: Dream, stock: number, lang: Lang) {
  return { slug: dream.slug, name: dream.name[lang], genre: dream.genre[lang], minutes: dream.minutes, age: dream.age, price: formatUsd(dream.price), in_stock: stock, whole_night: dream.wholeNight };
}

/**
 * Plain word overlap over name, genre, mood and description in both languages: the full knowledge
 * base is in the prompt anyway, and a buyer may ask in either language.
 */
function search(query: string): Dream[] {
  const words = query.toLowerCase().split(/[^a-zа-яё0-9]+/i).filter((w) => w.length > 2);
  const scored = CATALOG.map((dream) => {
    const texts = (["ru", "en"] as const).flatMap((lang) => {
      const d = dreamDetails(dream.slug, lang);
      return [dream.name[lang], dream.genre[lang], d?.mood.join(" "), d?.teaser, d?.goodFor, d?.feelings];
    });
    const text = texts.join(" ").toLowerCase();
    return { dream, score: words.filter((w) => text.includes(w.slice(0, Math.max(4, w.length - 2)))).length };
  });
  const hits = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  return (hits.length > 0 ? hits.slice(0, 4) : scored).map((s) => s.dream);
}

export interface ToolOutcome {
  /** JSON for the model. */
  result: unknown;
  /** One line for the «под капотом» view, e.g. `add_to_cart(forest-cabin, 1) ✓`. */
  trace: string;
  /** The buyer's cart or orders changed, so open screens should refresh. */
  changed: boolean;
}

const failed = (error: string, details?: unknown) => ({ error, details });

/** Stock in the «под капотом» trace: «3 шт.», «3 left». */
const PIECES: Record<Lang, (n: number) => string> = { ru: (n) => `${n} шт.`, en: (n) => `${n} left` };

export async function runTool(session: Session, name: string, input: unknown): Promise<ToolOutcome> {
  switch (name) {
    case "search_products": {
      const { query } = Query.parse(input);
      const stock = await sessionStock(session.id);
      const found = search(query);
      return { result: found.map((d) => dreamCard(d, stock[d.slug], session.lang)), trace: `search_products("${query}") · ${found.length}`, changed: false };
    }
    case "get_product": {
      const { slug: s } = Slug.parse(input);
      const dream = findDream(s);
      if (!dream) return { result: failed("unknown_slug"), trace: `get_product(${s}) ✗`, changed: false };
      const stock = await sessionStock(session.id);
      return { result: dreamCard(dream, stock[dream.slug], session.lang), trace: `get_product(${s}) = ${PIECES[session.lang](stock[dream.slug])}`, changed: false };
    }
    case "add_to_cart":
    case "update_cart": {
      const line = Line.parse(input);
      const run = name === "add_to_cart" ? addToCart : updateCartLine;
      const result = await run(session.id, line.slug, line.qty, toNight(line.night), session.lang);
      const mark = result.ok ? "✓" : `✗ ${result.error}`;
      return { result: result.ok ? result.value : failed(result.error, result.details), trace: `${name}(${line.slug}, ${line.qty}${line.night ? `, ${line.night}` : ""}) ${mark}`, changed: result.ok };
    }
    case "clear_cart":
      return { result: await clearCart(session.id), trace: "clear_cart() ✓", changed: true };
    case "get_cart": {
      const cart = await getCart(session.id, session.lang);
      return { result: cart, trace: `get_cart() = ${cart.total}`, changed: false };
    }
    case "place_order": {
      const result = await placeOrder(session);
      return {
        result: result.ok ? result.value : failed(result.error, result.details),
        trace: result.ok ? `place_order() = ${session.lang === "ru" ? "№" : "#"}${result.value.number}` : `place_order() ✗ ${result.error}`,
        changed: result.ok,
      };
    }
    case "get_my_orders": {
      const orders = await listOrders(session);
      return { result: orders.slice(0, 5).map((o) => ({ number: o.number, status: o.status, total: o.total })), trace: `get_my_orders() · ${orders.length}`, changed: false };
    }
    case "get_order_status": {
      const { number } = Number_.parse(input);
      const order = await getOrder(session, number);
      return { result: order ?? failed("not_found"), trace: `get_order_status(${number}) = ${order?.status ?? "not_found"}`, changed: false };
    }
    case "call_manager": {
      const { topic, summary, order_number } = Manager.parse(input);
      // Link the event to an order only if it is this buyer's own order.
      const own = order_number !== undefined && (await getOrder(session, order_number)) !== null;
      await callManager(session, topic, { [session.lang]: summary }, own ? order_number : undefined);
      return { result: { called: true }, trace: `call_manager(${topic}) ✓`, changed: false };
    }
    default:
      return { result: failed("unknown_tool"), trace: `${name}() ✗`, changed: false };
  }
}
