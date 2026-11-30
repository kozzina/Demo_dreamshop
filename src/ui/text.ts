import type { Lang } from "@/shared/lang";
import { plural, pluralEn } from "./format";

/**
 * Interface copy of the mini app in both languages. Russian is the original; English is
 * adapted for a foreign buyer. Shop content (sets, principles, statuses) lives in content.ts,
 * dream descriptions in the knowledge base.
 */
export interface ShopText {
  demo: string;
  demoTitle: string;
  demoFictional: string;
  close: string;
  toCatalog: string;
  backToCatalog: string;
  total: string;
  hello: string;

  nav: { label: string; catalog: string; sets: string; cart: string; orders: string; sonya: string; inCart: string };

  home: {
    titleTop: string;
    titleBottom: string;
    pickWithSonya: string;
    pickWithSonyaText: string;
    start: string;
    setsTitle: string;
    setsText: (count: number) => string;
    bestseller: string;
    bestsellerFallback: string;
    occasions: string;
    occasionsLabel: string;
    allDreams: string;
    inCatalog: (n: number) => string;
    loading: string;
    about: string;
  };

  dream: {
    back: string;
    moodLabel: string;
    lasts: string;
    allNight: string;
    allNightShort: string;
    age: string;
    inStock: string;
    none: string;
    pieces: (n: number) => string;
    inside: string;
    howItGoes: string;
    feelings: string;
    goodFor: string;
    notFor: string;
    goodToKnow: string;
    promiseLabel: string;
    similar: string;
  };

  buy: {
    soldOut: string;
    inCartQty: (n: number) => string;
    price: string;
    toCart: string;
    /** The link that replaces the button once the dream is in the cart. */
    goToCart: string;
    comingBack: string;
    pickNight: string;
    addedFor: (night: string) => string;
    alreadyInCart: (night: string) => string;
    rules: string;
    quantity: string;
    adding: string;
  };

  night: { legend: string; taken: string };
  stepper: { remove: string; less: string; more: string };

  cart: {
    title: string;
    loading: string;
    empty: string;
    emptyText: string;
    lead: (dreams: number, nights: number) => string;
    clear: string;
    clearConfirm: string;
    checkout: string;
    wholeNight: string;
    load: (dreams: number, max: number, minutes: string) => string;
    each: (price: string) => string;
    nightFor: (name: string) => string;
    qtyOf: (name: string) => string;
  };

  checkout: {
    title: string;
    back: string;
    loading: string;
    empty: string;
    emptyText: string;
    yourOrder: string;
    details: string;
    filledIn: string;
    demoDetails: readonly { label: string; value: string }[];
    next: string;
    nextSteps: readonly string[];
    paying: string;
    pay: (total: string) => string;
    note: string;
  };

  orders: {
    title: string;
    loading: string;
    empty: string;
    emptyText: string;
    placed: (n: number) => string;
    placedText: string;
    ask: string;
    order: (n: number) => string;
    statusLabel: (status: string) => string;
    nextStep: (status: string) => string;
    again: string;
  };

  sets: {
    title: string;
    lead: string;
    twoNights: string;
    noTwoNights: string;
    addedFor: (nights: string[]) => string;
    soldOut: string;
    adding: string;
    add: string;
    cart: string;
  };

  gift: {
    eyebrow: string;
    title: string;
    text: (months: number) => string;
    faceValue: string;
    sent: (amount: string) => string;
    sending: string;
    send: string;
    note: string;
  };

  sonya: {
    name: string;
    greeting: string;
    writeInChat: string;
    orPick: string;
    howSheAnswered: string;
    typing: string;
    sendFailed: string;
    inputLabel: string;
    placeholder: string;
    send: string;
    note: string;
  };
}

const RU: ShopText = {
  demo: "Демо",
  demoTitle: "Демо на вымышленных данных",
  demoFictional: "Демо · товары вымышлены",
  close: "Закрыть",
  toCatalog: "В каталог",
  backToCatalog: "Назад в каталог",
  total: "Итого",
  hello: "Здравствуйте",

  nav: { label: "Разделы магазина", catalog: "Каталог", sets: "Наборы", cart: "Корзина", orders: "Заказы", sonya: "Соня", inCart: " в корзине" },

  home: {
    titleTop: "Какой сон",
    titleBottom: "приснится сегодня?",
    pickWithSonya: "Подобрать с Соней",
    pickWithSonyaText: "Расскажите о настроении, а AI‑ассистент подберёт сон",
    start: "Начать",
    setsTitle: "Наборы и подарки",
    setsText: (count) => `${count} набора и сертификаты`,
    bestseller: "Хит магазина",
    bestsellerFallback: "Море из детства",
    occasions: "Поводы",
    occasionsLabel: "Подбор по поводу",
    allDreams: "Все сны",
    inCatalog: (n) => `${n} в каталоге`,
    loading: "Загружаем каталог…",
    about: "О мастерской",
  },

  dream: {
    back: "Назад в каталог",
    moodLabel: "Настроение",
    lasts: "Длится",
    allNight: "Всю ночь",
    allNightShort: "Вся ночь",
    age: "Возраст",
    inStock: "В наличии",
    none: "нет",
    pieces: (n) => `${n} шт.`,
    inside: "Что внутри",
    howItGoes: "Как пройдёт сон",
    feelings: "Ощущения",
    goodFor: "Подходит",
    notFor: "Не подходит",
    goodToKnow: "Важно знать",
    promiseLabel: "Гарантии мастерской",
    similar: "Похожие сны",
  },

  buy: {
    soldOut: "Нет в наличии",
    inCartQty: (n) => `В корзине: ${n}`,
    price: "Цена",
    toCart: "В корзину",
    goToCart: "В корзину",
    comingBack: "Скоро вернётся",
    pickNight: "Выбрать ночь",
    addedFor: (night) => `В корзине на ${night}`,
    alreadyInCart: (night) => `Этот сон уже в корзине на ${night} — добавим туда же. Ночь можно сменить в корзине.`,
    rules: "На одну ночь — до двух снов и до 6 часов. Занятые ночи отмечены.",
    quantity: "Количество",
    adding: "Кладём…",
  },

  night: { legend: "Ночь", taken: "занята" },
  stepper: { remove: "Убрать", less: "Меньше", more: "Больше" },

  cart: {
    title: "Корзина",
    loading: "Загружаем корзину…",
    empty: "Корзина пуста",
    emptyText: "Выберите сон в каталоге или попросите Соню подобрать.",
    lead: (dreams, nights) => `${dreams} ${plural(dreams, ["сон", "сна", "снов"])} на ${nights} ${plural(nights, ["ночь", "ночи", "ночей"])}`,
    clear: "Очистить корзину",
    clearConfirm: "Точно очистить? Нажмите ещё раз",
    checkout: "Оформить",
    wholeNight: "Занята целиком",
    load: (dreams, max, minutes) => `${dreams} из ${max} снов · ${minutes} из 6 ч`,
    each: (price) => `${price} за шт.`,
    nightFor: (name) => `Ночь для «${name}»`,
    qtyOf: (name) => `Количество «${name}»`,
  },

  checkout: {
    title: "Оформление",
    back: "В корзину",
    loading: "Загружаем заказ…",
    empty: "Нечего оформлять",
    emptyText: "Корзина пуста — выберите сон в каталоге.",
    yourOrder: "Ваш заказ",
    details: "Данные заказа",
    filledIn: "заполнены за вас",
    demoDetails: [
      { label: "Покупатель", value: "Луна" },
      { label: "Доставка", value: "Во сне · бесплатно" },
      { label: "Оплата", value: "Демо: деньги не списываются" },
    ],
    next: "Что будет дальше",
    nextSteps: ["Менеджер примет заказ", "Мастерская настроит сюжет под вашу ночь", "Сон придёт, когда вы уснёте"],
    paying: "Оформляем…",
    pay: (total) => `Оплатить ${total} (демо)`,
    note: "В демо данные вымышленные, деньги не списываются.",
  },

  orders: {
    title: "Мои заказы",
    loading: "Загружаем заказы…",
    empty: "Заказов пока нет",
    emptyText: "Оформленные сны и их статусы появятся здесь.",
    placed: (n) => `Заказ №${n} оформлен`,
    placedText: "Статус меняется сам — следите здесь или в чате с ботом.",
    ask: "Вопрос по заказу? Спросите Соню",
    order: (n) => `Заказ №${n}`,
    statusLabel: (status) => `Статус: ${status}`,
    nextStep: (status) => ` Дальше: ${status.toLowerCase()}.`,
    again: "Заказать ещё",
  },

  sets: {
    title: "Наборы и подарки",
    lead: "Два сна на две ночи подряд. Цена — сумма снов, без наценки. Удобно в подарок.",
    twoNights: "2 ночи",
    noTwoNights: "В ближайшие 30 ночей нет двух свободных подряд.",
    addedFor: (nights) => `В корзине: ${nights.join(" и ")}`,
    soldOut: "Нет в наличии",
    adding: "Добавляем…",
    add: "Добавить набор",
    cart: "Корзина",
  },

  gift: {
    eyebrow: "В подарок",
    title: "Подарочный сертификат",
    text: (months) => `Получатель сам выберет сон и ночь. Действует ${months} месяцев, оформляет менеджер.`,
    faceValue: "Номинал",
    sent: (amount) => `Заявка на ${amount} у менеджера — она уже в его ленте.`,
    sending: "Отправляем…",
    send: "Оформить сертификат",
    note: "Также любой сон или набор можно подарить: открытка с тизером сна бесплатно.",
  },

  sonya: {
    name: "Соня",
    greeting: "Я Соня, AI-ассистент магазина. Расскажите, какой сон хочется, — подберу и\u00a0положу в\u00a0корзину.",
    writeInChat: "Написать Соне в чат",
    orPick: "Или откройте подборку",
    howSheAnswered: "Как Соня получила ответ",
    typing: "Соня печатает",
    sendFailed: "Не получилось отправить. Проверьте связь и попробуйте ещё раз.",
    inputLabel: "Сообщение Соне",
    placeholder: "Какой сон хочется?",
    send: "Отправить",
    note: "Соня — AI-ассистент. До 20 сообщений в день.",
  },
};

const EN: ShopText = {
  demo: "Demo",
  demoTitle: "Demo with fictional data",
  demoFictional: "Demo · fictional products",
  close: "Close",
  toCatalog: "Browse dreams",
  backToCatalog: "Back to the catalog",
  total: "Total",
  hello: "Hello",

  nav: { label: "Shop sections", catalog: "Dreams", sets: "Sets", cart: "Cart", orders: "Orders", sonya: "Sonya", inCart: " in your cart" },

  home: {
    titleTop: "What will you",
    titleBottom: "dream tonight?",
    pickWithSonya: "Pick with Sonya",
    pickWithSonyaText: "Tell us how you feel and the AI assistant will find your dream",
    start: "Start",
    setsTitle: "Sets and gifts",
    setsText: (count) => `${count} sets and gift cards`,
    bestseller: "Bestseller",
    bestsellerFallback: "Childhood Sea",
    occasions: "Occasions",
    occasionsLabel: "Pick by occasion",
    allDreams: "All dreams",
    inCatalog: (n) => `${n} ${pluralEn(n, ["dream", "dreams"])}`,
    loading: "Loading the catalog…",
    about: "About the workshop",
  },

  dream: {
    back: "Back to the catalog",
    moodLabel: "Mood",
    lasts: "Length",
    allNight: "All night",
    allNightShort: "All night",
    age: "Age",
    inStock: "In stock",
    none: "none",
    pieces: (n) => String(n),
    inside: "What’s inside",
    howItGoes: "How the dream goes",
    feelings: "What you’ll feel",
    goodFor: "Good for",
    notFor: "Not for",
    goodToKnow: "Good to know",
    promiseLabel: "The workshop’s promises",
    similar: "Similar dreams",
  },

  buy: {
    soldOut: "Sold out",
    inCartQty: (n) => `In your cart: ${n}`,
    price: "Price",
    toCart: "Add to cart",
    goToCart: "View cart",
    comingBack: "Back soon",
    pickNight: "Pick a night",
    addedFor: (night) => `In your cart for ${night}`,
    alreadyInCart: (night) => `This dream is already in your cart for ${night}, so we’ll add it there. You can change the night in the cart.`,
    rules: "One night fits up to two dreams and up to 6 hours. Taken nights are marked.",
    quantity: "Quantity",
    adding: "Adding…",
  },

  night: { legend: "Night", taken: "taken" },
  stepper: { remove: "Remove", less: "Fewer", more: "More" },

  cart: {
    title: "Cart",
    loading: "Loading your cart…",
    empty: "Your cart is empty",
    emptyText: "Pick a dream in the catalog or ask Sonya to find one.",
    lead: (dreams, nights) => `${dreams} ${pluralEn(dreams, ["dream", "dreams"])} over ${nights} ${pluralEn(nights, ["night", "nights"])}`,
    clear: "Empty cart",
    clearConfirm: "Empty it? Tap again to confirm",
    checkout: "Check out",
    wholeNight: "Whole night taken",
    load: (dreams, max, minutes) => `${dreams} of ${max} dreams · ${minutes} of 6 hr`,
    each: (price) => `${price} each`,
    nightFor: (name) => `Night for “${name}”`,
    qtyOf: (name) => `Quantity of “${name}”`,
  },

  checkout: {
    title: "Checkout",
    back: "Back to cart",
    loading: "Loading your order…",
    empty: "Nothing to check out",
    emptyText: "Your cart is empty. Pick a dream in the catalog.",
    yourOrder: "Your order",
    details: "Order details",
    filledIn: "filled in for you",
    demoDetails: [
      { label: "Buyer", value: "Luna" },
      { label: "Delivery", value: "In your sleep · free" },
      { label: "Payment", value: "Demo: no money is charged" },
    ],
    next: "What happens next",
    nextSteps: ["A manager accepts the order", "The workshop tunes the story to your night", "The dream arrives when you fall asleep"],
    paying: "Placing your order…",
    pay: (total) => `Pay ${total} (demo)`,
    note: "The demo uses fictional data and no money is charged.",
  },

  orders: {
    title: "My orders",
    loading: "Loading your orders…",
    empty: "No orders yet",
    emptyText: "Your dreams and their statuses will show up here.",
    placed: (n) => `Order #${n} is placed`,
    placedText: "The status updates by itself. Follow it here or in the bot chat.",
    ask: "Question about an order? Ask Sonya",
    order: (n) => `Order #${n}`,
    statusLabel: (status) => `Status: ${status}`,
    nextStep: (status) => ` Next: ${status.toLowerCase()}.`,
    again: "Order again",
  },

  sets: {
    title: "Sets and gifts",
    lead: "Two dreams on two nights in a row. The price is just the two dreams added up, with no markup. Makes a great gift.",
    twoNights: "2 nights",
    noTwoNights: "There are no two free nights in a row in the next 30 days.",
    addedFor: (nights) => `In your cart: ${nights.join(" and ")}`,
    soldOut: "Sold out",
    adding: "Adding…",
    add: "Add the set",
    cart: "Cart",
  },

  gift: {
    eyebrow: "For a gift",
    title: "Gift card",
    text: (months) => `They pick the dream and the night themselves. Valid for ${months} months, issued by a manager.`,
    faceValue: "Amount",
    sent: (amount) => `Your ${amount} gift card request is already in the manager’s feed.`,
    sending: "Sending…",
    send: "Request a gift card",
    note: "You can also give any dream or set as a gift: a card with the dream’s teaser comes free.",
  },

  sonya: {
    name: "Sonya",
    greeting: "I’m Sonya, the shop’s AI assistant. Tell me what kind of dream you’re after, and I’ll find one and put it in your cart.",
    writeInChat: "Message Sonya in the chat",
    orPick: "Or open a selection",
    howSheAnswered: "How Sonya got her answer",
    typing: "Sonya is typing",
    sendFailed: "Couldn’t send it. Check your connection and try again.",
    inputLabel: "Message to Sonya",
    placeholder: "What would you like to dream?",
    send: "Send",
    note: "Sonya is an AI assistant. Up to 20 messages a day.",
  },
};

export const TEXT: Record<Lang, ShopText> = { ru: RU, en: EN };
