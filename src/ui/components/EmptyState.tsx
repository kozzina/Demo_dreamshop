"use client";

import Link from "next/link";
import { useHref } from "../lang";
import { Icon, type IconName } from "./Icon";
import styles from "./EmptyState.module.css";

/** An empty screen that says what is missing and where to go next. */
export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text: string; action: { href: string; label: string } }) {
  const href = useHref();
  return (
    <div className={styles.empty}>
      <span className={styles.icon}>
        <Icon name={icon} size={28} />
      </span>
      <h2>{title}</h2>
      <p>{text}</p>
      <Link href={href(action.href)} className={styles.action}>{action.label}</Link>
    </div>
  );
}
