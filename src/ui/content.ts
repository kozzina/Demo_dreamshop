import type { DreamSlug } from "@/domain/catalog";
import type { Lang } from "@/shared/lang";

/**
 * Shop copy for the mini app screens. Every line comes from the knowledge base
 * (content/knowledge.md, English: content/knowledge.en.md, sections 1, 2 and 5);
 * dream descriptions themselves are read from the knowledge base directly.
 */

/** Sets from section 5: dreams go on consecutive nights, in this order. Price is the sum of the dreams. */
export interface DreamSet {
  id: string;
  name: string;
  pitch: string;
  dreams: readonly DreamSlug[];
}

export interface ShopContent {
  motto: string;
  story: string;
  principles: readonly string[];
  /** One label per cover, from the «Нюансы» of each dream. Low stock is shown instead when it applies. */
  badges: Partial<Record<DreamSlug, string>>;
  sets: readonly DreamSet[];
  /** Quick asks for Sonya: in the site chat they are sent as messages, in Telegram they open the matching selection. */
  assistantPrompts: readonly { label: string; href: string }[];
  /** What the buyer sees under each status: the shop's own words (knowledge base, section 4). */
  statusNote: Record<string, string>;
  greeting: (hour: number) => string;
}

const SET_DREAMS = {
  reboot: ["forest-cabin", "no-alarm-sleep"],
  childhood: ["childhood-sea", "cat-cafe"],
  "big-day": ["no-alarm-sleep", "exam-passed"],
} as const satisfies Record<string, readonly DreamSlug[]>;

export const CONTENT: Record<Lang, ShopContent> = {
  ru: {
    motto: "Выспаться — тоже приключение",
    story:
      "Мастерская началась с одного сна — «Моря из детства», которое основательница собрала для бабушки. Сейчас в каталоге десять снов, и каждый проверен на тестовых ночах.",
    principles: ["Без кошмаров и резких звуков", "Добрые финалы", "Мягкое пробуждение"],
    badges: {
      "childhood-sea": "Хит",
      "flight-over-city": "Лимитированная серия",
      "no-alarm-sleep": "Вся ночь",
      "first-snow": "Поставка в декабре",
      "library-night": "Разные финалы",
      "exam-passed": "Можно в паре",
      "forest-cabin": "Долгий сюжет",
      "cat-cafe": "Без аллергии",
    },
    sets: [
      { id: "reboot", name: "Перезагрузка", pitch: "Отключиться в лесном домике, а на следующую ночь — просто выспаться.", dreams: SET_DREAMS.reboot },
      { id: "childhood", name: "Детство", pitch: "Море, песок и коты, которые выбрали вас. Тёплый подарок родителям и друзьям.", dreams: SET_DREAMS.childhood },
      { id: "big-day", name: "Перед большим днём", pitch: "Выспаться за две ночи до события, а накануне — услышать «получилось».", dreams: SET_DREAMS["big-day"] },
    ],
    assistantPrompts: [
      { label: "Хочу выспаться", href: "/app?mood=calm" },
      { label: "Что-нибудь яркое", href: "/app?mood=adventure" },
      { label: "Перед экзаменом", href: "/app?mood=big-day" },
      { label: "Нужно вдохновение", href: "/app?mood=inspiration" },
      { label: "Сон для ребёнка", href: "/app?mood=kids" },
      { label: "Подарок", href: "/app/sets#gift" },
    ],
    statusNote: {
      new: "Заказ оформлен. Скоро его возьмут в работу.",
      accepted: "Заказ взяли в работу. Подготовка занимает пару минут.",
      assembling: "Мастерская настраивает сюжет под вашу ночь.",
      delivering: "Сон готов и ждёт ночи. Просто ложитесь спать.",
      delivered: "Надеемся, вам понравилось.",
      cancelled: "Заказ отменён, деньги вернутся (в демо — условно).",
    },
    /** «Доброй ночи» before 5, morning until 12, day until 18, evening after. */
    greeting: (hour) => (hour < 5 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер"),
  },
  en: {
    motto: "A good night’s sleep is an adventure too",
    story:
      "The workshop began with a single dream: “Childhood Sea”, which the founder made for her grandmother. Today there are ten dreams in the catalog, and each one has been tried out on test nights.",
    principles: ["No nightmares or sudden noises", "Kind endings", "A gentle wake-up"],
    badges: {
      "childhood-sea": "Bestseller",
      "flight-over-city": "Limited edition",
      "no-alarm-sleep": "All night",
      "first-snow": "Back in December",
      "library-night": "Different endings",
      "exam-passed": "Pairs well",
      "forest-cabin": "Long story",
      "cat-cafe": "Allergy-free",
    },
    sets: [
      { id: "reboot", name: "Reboot", pitch: "Switch off in a cabin in the woods, then catch up on sleep the night after.", dreams: SET_DREAMS.reboot },
      { id: "childhood", name: "Childhood", pitch: "The sea, warm sand and cats that pick you. A cozy gift for parents and friends.", dreams: SET_DREAMS.childhood },
      { id: "big-day", name: "Before the Big Day", pitch: "A full night’s sleep two nights before the event, and on the eve, the feeling of “you did it”.", dreams: SET_DREAMS["big-day"] },
    ],
    assistantPrompts: [
      { label: "I need a good sleep", href: "/app?mood=calm" },
      { label: "Something exciting", href: "/app?mood=adventure" },
      { label: "Before an exam", href: "/app?mood=big-day" },
      { label: "I need inspiration", href: "/app?mood=inspiration" },
      { label: "A dream for my kid", href: "/app?mood=kids" },
      { label: "A gift", href: "/app/sets#gift" },
    ],
    statusNote: {
      new: "Your order is placed. It will be picked up shortly.",
      accepted: "Your order has been accepted. Getting it ready takes a couple of minutes.",
      assembling: "The workshop is tuning the story to your night.",
      delivering: "Your dream is ready and waiting for the night. Just go to sleep.",
      delivered: "We hope you enjoyed it.",
      cancelled: "Your order is cancelled and the money will be refunded (in the demo, notionally).",
    },
    greeting: (hour) => (hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"),
  },
};
