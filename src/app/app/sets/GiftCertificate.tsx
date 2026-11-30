"use client";

import { useState } from "react";
import { CERTIFICATE_AMOUNTS, CERTIFICATE_VALID_MONTHS } from "@/domain/certificates";
import type { Cents } from "@/domain/money";
import { api } from "@/ui/api";
import { Icon } from "@/ui/components/Icon";
import { errorMessage } from "@/ui/errors";
import { typo } from "@/ui/format";
import { useLang, useText } from "@/ui/lang";
import { useShop } from "@/ui/shop-context";
import { haptic } from "@/ui/telegram";
import styles from "./gift.module.css";

/** Face values are whole dollars: «$25», not «$25.00». */
const faceValue = (amount: Cents) => `$${amount / 100}`;

type State = { kind: "idle" } | { kind: "busy" } | { kind: "sent"; amount: string } | { kind: "error"; text: string };

/** A gift certificate request: the manager issues it, so the button sends a request to the manager feed. */
export function GiftCertificate() {
  const { ready } = useShop();
  const [amount, setAmount] = useState<Cents>(CERTIFICATE_AMOUNTS[1]);
  const [state, setState] = useState<State>({ kind: "idle" });
  const lang = useLang();
  const t = useText().gift;

  async function send() {
    setState({ kind: "busy" });
    const result = await api.requestCertificate(amount);
    haptic(result.ok ? "success" : "error");
    setState(result.ok ? { kind: "sent", amount: faceValue(amount) } : { kind: "error", text: errorMessage(result.error, lang) });
  }

  return (
    <section id="gift" className={styles.gift} aria-labelledby="gift-title">
      <span className={styles.ribbon} aria-hidden />
      <p className={styles.eyebrow}>{t.eyebrow}</p>
      <h2 id="gift-title">{t.title}</h2>
      <p className={styles.text}>{typo(t.text(CERTIFICATE_VALID_MONTHS), lang)}</p>

      <fieldset className={styles.amounts} disabled={state.kind === "busy"}>
        <legend className="visually-hidden">{t.faceValue}</legend>
        {CERTIFICATE_AMOUNTS.map((value) => (
          <label key={value} className={styles.amount}>
            <input type="radio" name="certificate" checked={amount === value} onChange={() => setAmount(value)} />
            {faceValue(value)}
          </label>
        ))}
      </fieldset>

      {state.kind === "sent" ? (
        <p className={styles.sent} role="status">
          <Icon name="check" size={20} />
          <span>{typo(t.sent(state.amount), lang)}</span>
        </p>
      ) : (
        <button type="button" className={styles.send} disabled={!ready || state.kind === "busy"} onClick={send}>
          {state.kind === "busy" ? t.sending : t.send}
        </button>
      )}
      {state.kind === "error" && (
        <p className={styles.error} role="alert">
          {state.text}
        </p>
      )}
      <p className={styles.note}>{t.note}</p>
    </section>
  );
}
