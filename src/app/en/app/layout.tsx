import type { Metadata, Viewport } from "next";
import { ShopShell } from "@/ui/ShopShell";

export const metadata: Metadata = { title: "Dream Shop" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f4f0fa" };

/** The English mini app: the same screens as /app, with English copy and an English knowledge base. */
export default function ShopLayoutEn({ children }: LayoutProps<"/en/app">) {
  return <ShopShell lang="en">{children}</ShopShell>;
}
