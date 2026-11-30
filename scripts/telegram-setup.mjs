/**
 * One-off bot setup after a deploy: webhook, menu button that opens the mini app, profile texts.
 * Usage: APP_URL=https://… npm run telegram:setup   (token and secret come from .env.local)
 * Safe to run again: every call overwrites the previous value.
 */
const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, APP_URL } = process.env;
if (!token || !secret || !APP_URL) throw new Error("Need TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and APP_URL");
const appUrl = APP_URL.replace(/\/$/, "");

async function call(method, params) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  const body = await res.json();
  // Print only the method and Telegram's answer, never the URL with the token.
  console.log(method, body.ok ? "ok" : `failed: ${body.description}`);
  if (!body.ok) process.exitCode = 1;
}

await call("setWebhook", {
  url: `${appUrl}/api/telegram/webhook`,
  secret_token: secret,
  allowed_updates: ["message"],
  drop_pending_updates: true,
});
// The default menu button opens the Russian shop; the bot gives English speakers their own
// button in their chat on /start, and the mini app moves an English session to /en/app.
await call("setChatMenuButton", { menu_button: { type: "web_app", text: "Магазин", web_app: { url: `${appUrl}/app` } } });

// Profile texts: Russian for Russian-language Telegram clients, English for everyone else —
// the same rule the shop uses to pick a buyer's language (src/shared/lang.ts).
const PROFILE = {
  ru: {
    start: "Начать сначала",
    short: "Демо магазина с мини-приложением и AI-ассистентом. Товары вымышленные.",
    long: "Демо интернет-магазина с мини-приложением и AI-ассистентом. Товары вымышленные, деньги не списываются.",
  },
  en: {
    start: "Start over",
    short: "A demo shop with a mini app and an AI assistant. The products are fictional.",
    long: "A demo online shop with a mini app and an AI assistant. The products are fictional and no money is charged.",
  },
};
for (const [lang, text] of [["ru", PROFILE.ru], ["", PROFILE.en]]) {
  const language_code = lang || undefined;
  await call("setMyCommands", { commands: [{ command: "start", description: text.start }], language_code });
  await call("setMyShortDescription", { short_description: text.short, language_code });
  await call("setMyDescription", { description: text.long, language_code });
}
