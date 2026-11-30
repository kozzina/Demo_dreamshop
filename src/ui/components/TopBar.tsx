"use client";

import Link from "next/link";
import { useHref, useText } from "../lang";
import { Icon } from "./Icon";
import styles from "./TopBar.module.css";

/** Inner screens: round «back», a centred title and the demo mark, as in the reference. */
export function TopBar({ title, back }: { title: string; back?: { href: string; label: string } }) {
  const t = useText();
  const href = useHref();
  return (
    <div className={styles.bar}>
      {back ? (
        <Link href={href(back.href)} className={styles.round} aria-label={back.label}>
          <Icon name="back" size={20} />
        </Link>
      ) : (
        <span />
      )}
      <h1 className={styles.title}>{title}</h1>
      <span className={styles.demo} title={t.demoTitle}>
        {t.demo}
      </span>
    </div>
  );
}
