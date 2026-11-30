"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { routeOf } from "@/shared/lang";
import { useHref, useText } from "../lang";
import type { ShopText } from "../text";
import { useShop } from "../shop-context";
import { useAssistant } from "../assistant";
import { Icon, type IconName } from "./Icon";
import styles from "./ShopNav.module.css";

interface Tab {
  href: string;
  label: keyof ShopText["nav"];
  icon: IconName;
  active: (pathname: string) => boolean;
}

const LEFT: Tab[] = [
  { href: "/app", label: "catalog", icon: "moon", active: (p) => p === "/app" || p.startsWith("/app/dream") },
  { href: "/app/sets", label: "sets", icon: "layers", active: (p) => p.startsWith("/app/sets") },
];
const RIGHT: Tab[] = [
  { href: "/app/cart", label: "cart", icon: "bag", active: (p) => p.startsWith("/app/cart") || p.startsWith("/app/checkout") },
  { href: "/app/orders", label: "orders", icon: "receipt", active: (p) => p.startsWith("/app/orders") },
];

/** Floating glass tab bar with Sonya in the middle, as in the reference. */
export function ShopNav() {
  // Tabs match the route without its language prefix: /en/app/cart is the cart too.
  const pathname = routeOf(usePathname());
  const t = useText().nav;
  const href = useHref();
  const { cartCount } = useShop();
  const { openAssistant } = useAssistant();

  const link = (tab: Tab) => (
    <Link key={tab.href} href={href(tab.href)} className={styles.tab} aria-current={tab.active(pathname) ? "page" : undefined}>
      <span className={styles.icon}>
        <Icon name={tab.icon} size={22} />
        {tab.href === "/app/cart" && cartCount > 0 && (
          <span className={styles.badge}>
            {cartCount}
            <span className="visually-hidden">{t.inCart}</span>
          </span>
        )}
      </span>
      {t[tab.label]}
    </Link>
  );

  return (
    <nav className={styles.nav} aria-label={t.label}>
        <div className={styles.bar}>
          {LEFT.map(link)}
          <button type="button" className={styles.assistant} onClick={openAssistant} aria-haspopup="dialog">
            <span className={styles.assistantButton}>
              <Icon name="sparkle" size={26} />
            </span>
            {t.sonya}
          </button>
          {RIGHT.map(link)}
        </div>
    </nav>
  );
}
