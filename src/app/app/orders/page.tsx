"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type CSSProperties } from "react";
import { coverPath } from "@/domain/catalog";
import { ORDER_STATUSES } from "@/domain/order";
import type { OrderView } from "@/shared/contract";
import { api } from "@/ui/api";
import { EmptyState } from "@/ui/components/EmptyState";
import { SkeletonCards } from "@/ui/components/Skeleton";
import { Icon } from "@/ui/components/Icon";
import { TopBar } from "@/ui/components/TopBar";
import { nightLabel, STATUS_LABELS } from "@/ui/format";
import { useContent, useHref, useLang, useText } from "@/ui/lang";
import { useAssistant } from "@/ui/assistant";
import styles from "./orders.module.css";

/** Statuses change in the manager feed on the site; the list polls so the buyer sees it live. */
const POLL_MS = 3000;

export default function OrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const placed = Number(useSearchParams().get("placed"));
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const { openAssistant } = useAssistant();
  const t = useText().orders;
  const { toCatalog } = useText();

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const result = await api.orders();
      if (alive && result.ok) setOrders(result.data);
    };
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const bar = <TopBar title={t.title} />;
  if (orders === null) {
    return (
      <>
        {bar}
        <SkeletonCards count={2} lines={2} label={t.loading} />
      </>
    );
  }
  if (orders.length === 0) {
    return (
      <>
        {bar}
        <EmptyState icon="receipt" title={t.empty} text={t.emptyText} action={{ href: "/app", label: toCatalog }} />
      </>
    );
  }

  return (
    <>
      {bar}
      {placed > 0 && (
        <section className={styles.success} role="status">
          <span className={styles.successIcon}>
            <Icon name="check" size={30} />
          </span>
          <h2>{t.placed(placed)}</h2>
          <p>{t.placedText}</p>
        </section>
      )}
      <ul className={`${styles.list} appear`}>
        {orders.map((order) => (
          <OrderCard key={order.number} order={order} highlight={order.number === placed} />
        ))}
      </ul>
      <button type="button" className={styles.ask} onClick={openAssistant}>
        <Icon name="sparkle" size={18} />
        {t.ask}
      </button>
    </>
  );
}

function OrderCard({ order, highlight }: { order: OrderView; highlight: boolean }) {
  const cancelled = order.status === "cancelled";
  const step = ORDER_STATUSES.indexOf(order.status as (typeof ORDER_STATUSES)[number]);
  const progress = step < 0 ? 0 : step / (ORDER_STATUSES.length - 1);
  const next = ORDER_STATUSES[step + 1];
  const lang = useLang();
  const t = useText().orders;
  const { total } = useText();
  const { statusNote } = useContent();
  const href = useHref();
  const label = STATUS_LABELS[lang];

  return (
    <li className={styles.order} data-highlight={highlight || undefined}>
      <div className={styles.head}>
        <b>{t.order(order.number)}</b>
        <span className={styles.status} data-status={order.status}>
          {label[order.status]}
        </span>
      </div>

      {!cancelled && (
        <ol className={styles.steps} style={{ "--progress": progress } as CSSProperties} aria-label={t.statusLabel(label[order.status])}>
          {ORDER_STATUSES.map((status, i) => (
            <li key={status} data-done={i <= step || undefined} aria-current={i === step ? "step" : undefined}>
              <span className={styles.dot} aria-hidden />
              <span className="visually-hidden">{label[status]}</span>
            </li>
          ))}
        </ol>
      )}
      <p className={styles.note}>
        {statusNote[order.status]}
        {!cancelled && next && <span>{t.nextStep(label[next])}</span>}
      </p>

      <ul className={styles.items}>
        {order.items.map((item) => (
          <li key={item.slug}>
            <span className={styles.thumb}>
              <Image src={coverPath(item.slug)} alt="" fill sizes="44px" />
            </span>
            <span className={styles.itemText}>
              <span className={styles.itemName}>
                {item.name}
                {item.qty > 1 && ` × ${item.qty}`}
              </span>
              <span className={styles.itemNight}>{nightLabel(item.night, lang)}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className={styles.total}>
        <span>{total}</span>
        <b>{order.total}</b>
      </div>
      {order.status === "delivered" && (
        <Link href={href("/app")} className={styles.again}>
          {t.again}
        </Link>
      )}
    </li>
  );
}
