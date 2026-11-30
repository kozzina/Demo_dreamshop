import type { Metadata, Viewport } from "next";
import { ShopShell } from "@/ui/ShopShell";

export const metadata: Metadata = { title: "Dream Shop" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f4f0fa" };

/** The Russian mini app; the English one is the same shell at /en/app. */
export default function ShopLayout({ children }: LayoutProps<"/app">) {
  return <ShopShell lang="ru">{children}</ShopShell>;
}
