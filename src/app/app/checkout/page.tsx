"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { coverPath } from "@/domain/catalog";
import { api } from "@/ui/api";
import { EmptyState } from "@/ui/components/EmptyState";
import { SkeletonCards } from "@/ui/components/Skeleton";
import { Icon, type IconName } from "@/ui/components/Icon";
import { TopBar } from "@/ui/components/TopBar";
import { errorMessage } from "@/ui/errors";
import { nightLabel, typo } from "@/ui/format";
import { useHref, useLang, useText } from "@/ui/lang";
import { useShop } from "@/ui/shop-context";
import { haptic } from "@/ui/telegram";
import styles from "./checkout.module.css";

/**
 * The demo never asks for personal or payment details: the order data is fictional and shown as text
 * (ShopText.checkout.demoDetails). What happens after «Оплатить» is in the shop's own words
 * (knowledge base, section 4); these are the icons of those three steps.
 */
const NEXT_STEP_ICONS: IconName[] = ["receipt", "sparkle", "moon"];

export default function CheckoutPage() {
  const { cart, refresh, ready } = useShop();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lang = useLang();
  const t = useText().checkout;
  const { toCatalog, total } = useText();
  const href = useHref();

  async function pay() {
    setBusy(true);
    setError(null);
    const result = await api.placeOrder();
    if (!result.ok) {
      haptic("error");
      setError(errorMessage(result.error, lang));
      setBusy(false);
      return;
    }
    haptic("success");
    await refresh();
    router.push(href(`/app/orders?placed=${result.data.number}`));
  }

  if (!ready) {
    return (
      <>
        <TopBar title={t.title} back={{ href: "/app/cart", label: t.back }} />
        <SkeletonCards count={2} lines={2} label={t.loading} />
      </>
    );
  }

  if (cart.items.length === 0 && !busy) {
    return (
      <>
        <TopBar title={t.title} back={{ href: "/app/cart", label: t.back }} />
        <EmptyState icon="bag" title={t.empty} text={t.emptyText} action={{ href: "/app", label: toCatalog }} />
      </>
    );
  }

  return (
    <>
      <TopBar title={t.title} back={{ href: "/app/cart", label: t.back }} />

      <section className={`${styles.card} appear`} aria-labelledby="checkout-items">
        <h2 id="checkout-items">{t.yourOrder}</h2>
        <ul className={styles.items}>
          {cart.items.map((item) => (
            <li key={item.slug}>
              <span className={styles.thumb}>
                <Image src={coverPath(item.slug)} alt="" fill sizes="48px" />
              </span>
              <span className={styles.itemText}>
                <b>
                  {item.name}
                  {item.qty > 1 && <span className={styles.qty}> × {item.qty}</span>}
                </b>
                <span>
                  <Icon name="moon" size={13} />
                  {nightLabel(item.night, lang)}
                </span>
              </span>
              <span className={styles.itemPrice}>{item.price}</span>
            </li>
          ))}
        </ul>
        <div className={styles.total}>
          <span>{total}</span>
          <b>{cart.total}</b>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="checkout-details">
        <h2 id="checkout-details">
          {t.details} <span className={styles.demoTag}>{t.filledIn}</span>
        </h2>
        <dl className={styles.details}>
          {t.demoDetails.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.next} aria-labelledby="checkout-next">
        <h2 id="checkout-next">{t.next}</h2>
        <ol>
          {t.nextSteps.map((step, i) => (
            <li key={step}>
              <span className={styles.nextIcon}>
                <Icon name={NEXT_STEP_ICONS[i]} size={18} />
              </span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button type="button" className={styles.pay} disabled={busy || !ready} onClick={pay}>
        {busy ? t.paying : t.pay(cart.total)}
      </button>
      <p className={styles.note}>{typo(t.note, lang)}</p>
    </>
  );
}
