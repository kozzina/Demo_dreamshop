"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { ChatLine } from "@/shared/contract";
import { api } from "../api";
import { useContent, useHref, useText } from "../lang";
import { useShop } from "../shop-context";
import { hoodOn, subscribeHood } from "../hood";
import { canReturnToChat, returnToChat } from "../telegram";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";
import styles from "./AssistantSheet.module.css";
import { scrollToEnd } from "@/ui/scroll-to-end";

const subscribeNever = () => () => {};

/**
 * Sonya. Inside Telegram she lives in the bot chat, so the sheet sends the buyer there and keeps
 * quick selections. On the site the sheet is the chat itself, on the same API and the same sandbox.
 */
export function AssistantSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inTelegram = useSyncExternalStore(subscribeNever, canReturnToChat, () => false);
  const t = useText().sonya;
  return (
    <Sheet open={open} onClose={onClose} title={t.name}>
      {inTelegram ? <TelegramHint onClose={onClose} /> : <Chat open={open} />}
    </Sheet>
  );
}

function Intro() {
  const t = useText().sonya;
  return (
    <div className={styles.intro}>
      <span className={styles.avatar}>
        <Icon name="sparkle" size={26} />
      </span>
      <p>{t.greeting}</p>
    </div>
  );
}

function TelegramHint({ onClose }: { onClose: () => void }) {
  const t = useText().sonya;
  const { assistantPrompts } = useContent();
  const href = useHref();
  return (
    <>
      <Intro />
      <button type="button" className={styles.chatButton} onClick={returnToChat}>
        <Icon name="chat" size={20} />
        {t.writeInChat}
      </button>
      <p className={styles.label}>{t.orPick}</p>
      <ul className={styles.prompts}>
        {assistantPrompts.map((prompt) => (
          <li key={prompt.label}>
            <Link href={href(prompt.href)} onClick={onClose}>
              {prompt.label}
              <Icon name="arrow" size={16} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** A chat line; Sonya's answers in this visit also keep the tool calls behind them. */
type Line = ChatLine & { trace?: string[] };

function Chat({ open }: { open: boolean }) {
  const { refresh, ready } = useShop();
  const hood = useSyncExternalStore(subscribeHood, hoodOn, () => false);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const t = useText().sonya;
  const { assistantPrompts } = useContent();

  useEffect(() => {
    if (!open || !ready || lines !== null) return;
    api.chat().then((result) => setLines(result.ok ? result.data : []));
  }, [open, ready, lines]);

  useEffect(() => {
    scrollToEnd(end.current, true);
  }, [lines, thinking]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || thinking) return;
    setDraft("");
    setLines((prev) => [...(prev ?? []), { role: "buyer", text: clean }]);
    setThinking(true);
    const result = await api.sendChat(clean);
    setThinking(false);
    const answers = result.ok ? result.data.messages : [t.sendFailed];
    const trace = result.ok ? result.data.trace : [];
    setLines((prev) => [...(prev ?? []), ...answers.map((answer, i) => ({ role: "assistant" as const, text: answer, trace: i === 0 ? trace : undefined }))]);
    if (result.ok && result.data.changed) await refresh();
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
  };

  return (
    <div className={styles.chat}>
      <div className={styles.log} aria-live="polite">
        <Intro />
        {lines?.map((line, i) => (
          <Fragment key={i}>
            {hood && line.trace && line.trace.length > 0 && (
              <ul className={styles.trace} aria-label={t.howSheAnswered}>
                {line.trace.map((step) => (
                  <li key={step}>→ {step}</li>
                ))}
              </ul>
            )}
            <p className={line.role === "buyer" ? styles.buyer : styles.sonya}>{line.text}</p>
          </Fragment>
        ))}
        {thinking && (
          <p className={`${styles.sonya} ${styles.typing}`} aria-label={t.typing}>
            <span />
            <span />
            <span />
          </p>
        )}
        <div ref={end} />
      </div>

      {lines !== null && lines.length === 0 && !thinking && (
        <ul className={styles.chips}>
          {assistantPrompts.map((prompt) => (
            <li key={prompt.label}>
              <button type="button" onClick={() => send(prompt.label)}>
                {prompt.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className={styles.composer} onSubmit={submit}>
        <label className="visually-hidden" htmlFor="sonya-input">
          {t.inputLabel}
        </label>
        <input
          id="sonya-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.placeholder}
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" aria-label={t.send} disabled={!draft.trim() || thinking}>
          <Icon name="arrow" size={20} />
        </button>
      </form>
      <p className={styles.note}>{t.note}</p>
    </div>
  );
}
