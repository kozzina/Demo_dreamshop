import { Manrope, Unbounded } from "next/font/google";
import type { ReactNode } from "react";
import type { Lang } from "@/shared/lang";
import styles from "@/app/app/shop.module.css";
import { AssistantProvider } from "./assistant";
import { ShopNav } from "./components/ShopNav";
import { LangProvider } from "./lang";
import { ShopProvider } from "./shop-context";

/** Display face for titles: wide, soft, a little dreamy; Manrope stays for everything you read. */
const display = Unbounded({ subsets: ["cyrillic", "latin"], weight: ["500", "600"], variable: "--font-display" });
const sans = Manrope({ subsets: ["cyrillic", "latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans" });

/**
 * The mini app: the same pages run inside Telegram and in the buyer phone on the site,
 * in Russian at /app and in English at /en/app. Each screen draws its own top bar;
 * the tab bar and Sonya are shared.
 */
export function ShopShell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <LangProvider lang={lang}>
      <ShopProvider lang={lang}>
        <div className={`${styles.shop} ${sans.variable} ${display.variable}`}>
          {/* Inside the themed root, so the sheet inherits the shop's fonts and tokens. */}
          <AssistantProvider>
            <main className={styles.main}>{children}</main>
            <ShopNav />
          </AssistantProvider>
        </div>
      </ShopProvider>
    </LangProvider>
  );
}
