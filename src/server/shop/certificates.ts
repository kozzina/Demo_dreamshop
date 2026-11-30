import "server-only";
import { after } from "next/server";
import { CERTIFICATE_VALID_MONTHS } from "@/domain/certificates";
import { formatUsd, type Cents } from "@/domain/money";
import { sendMessage } from "../telegram/bot-api";
import { callManager } from "./manager-requests";
import type { Session } from "./sessions";
import type { Lang } from "@/shared/lang";

/**
 * A certificate is issued by a manager (knowledge base, section 5), so a request is a call for
 * a human in the manager feed — the same path the assistant uses. In Telegram the buyer also
 * gets a confirmation from Sonya in the chat.
 */
const CONFIRMATION: Record<Lang, (price: string) => string> = {
  ru: (price) => `Передала менеджеру заявку на подарочный сертификат на ${price}. Он действует ${CERTIFICATE_VALID_MONTHS} месяцев.`,
  en: (price) => `I’ve passed your request for a ${price} gift card to a manager. It’s valid for ${CERTIFICATE_VALID_MONTHS} months.`,
};

export async function requestCertificate(session: Session, amount: Cents) {
  const price = formatUsd(amount);
  // Both languages: the request shows up in the Russian and the English manager feed alike.
  const result = await callManager(session, "certificate", { ru: `Подарочный сертификат на ${price}`, en: `Gift card for ${price}` });
  const chatId = session.telegramChatId;
  if (chatId) {
    after(() =>
      sendMessage(chatId, CONFIRMATION[session.lang](price)).catch((err) =>
        console.error("[certificate notice]", err),
      ),
    );
  }
  return result;
}
