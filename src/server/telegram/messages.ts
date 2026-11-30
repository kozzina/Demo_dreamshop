import type { OrderStatus } from "@/domain/order";
import type { Lang } from "@/shared/lang";

/** Everything the shop bot says on its own (the assistant's replies come from the model). */

export const GREETING: Record<Lang, string> = {
  ru: "Здравствуйте! Я Соня из Dream Shop. Можно открыть магазин кнопкой ниже или просто рассказать, какой сон хочется, — подберу.\n\nДемо: товары вымышленные, деньги не списываются.",
  en: "Hi! I’m Sonya from Dream Shop. Open the shop with the button below, or just tell me what kind of dream you’d like and I’ll find one.\n\nDemo: the products are fictional and no money is charged.",
};

export const OPEN_SHOP_BUTTON: Record<Lang, string> = { ru: "Открыть магазин", en: "Open the shop" };

/** Under a reply that changed the cart: one tap to see it. */
export const OPEN_CART_BUTTON: Record<Lang, string> = { ru: "Открыть корзину", en: "Open the cart" };

/** The bot's menu button, set per chat for English speakers (the default one is Russian). */
export const MENU_BUTTON: Record<Lang, string> = { ru: "Магазин", en: "Shop" };

export interface OrderNotice {
  number: number;
  status: OrderStatus;
  total: string;
  items: { name: string; night: string }[];
}

const DAY: Record<Lang, Intl.DateTimeFormat> = {
  ru: new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", timeZone: "UTC" }),
  en: new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }),
};
const nightLabel = (night: string, lang: Lang) => DAY[lang].format(new Date(`${night}T00:00:00Z`));

const firstNightOf = (order: OrderNotice) => order.items.map((item) => item.night).sort()[0];

const NOTICES: Record<Lang, Record<OrderStatus, (order: OrderNotice) => string>> = {
  ru: {
    new: (order) => {
      const lines = order.items.map((item) => `«${item.name}», ночь на ${nightLabel(item.night, "ru")}`).join("; ");
      return `Заказ №${order.number} оформлен: ${lines}. Итого ${order.total}.`;
    },
    accepted: (order) => `Заказ №${order.number} взяли в работу. Обычно подготовка занимает пару минут, по готовности напишу.`,
    assembling: (order) => `Заказ №${order.number}: мастерская настраивает сюжет под вашу ночь.`,
    delivering: (order) => {
      const night = firstNightOf(order);
      return `Заказ №${order.number}: сон готов и ждёт ночи ${night ? nightLabel(night, "ru") : ""}. Просто ложитесь спать.`;
    },
    delivered: (order) => `Заказ №${order.number} доставлен. Хороших снов!`,
    cancelled: (order) => `Заказ №${order.number} отменён.`,
  },
  en: {
    new: (order) => {
      const lines = order.items.map((item) => `“${item.name}” for the night of ${nightLabel(item.night, "en")}`).join("; ");
      return `Order #${order.number} is placed: ${lines}. Total ${order.total}.`;
    },
    accepted: (order) => `Order #${order.number} has been accepted. Getting it ready usually takes a couple of minutes; I’ll let you know when it’s done.`,
    assembling: (order) => `Order #${order.number}: the workshop is tuning the story to your night.`,
    delivering: (order) => {
      const night = firstNightOf(order);
      return `Order #${order.number}: your dream is ready and waiting for the night${night ? ` of ${nightLabel(night, "en")}` : ""}. Just go to sleep.`;
    },
    delivered: (order) => `Order #${order.number} is delivered. Sweet dreams!`,
    cancelled: (order) => `Order #${order.number} is cancelled.`,
  },
};

/** The message the buyer gets when their order is placed or moves on. */
export function orderNotice(order: OrderNotice, lang: Lang = "ru"): string | null {
  return NOTICES[lang][order.status](order);
}
