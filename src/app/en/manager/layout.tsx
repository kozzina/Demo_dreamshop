import type { Metadata, Viewport } from "next";
import "@/app/manager/manager.css";

export const metadata: Metadata = { title: "Manager · Dream Shop" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f7f7f7" };

/** The manager's phone in English: the same service bot chat, shown in the right phone of the English case page. */
export default function ManagerLayoutEn({ children }: LayoutProps<"/en/manager">) {
  return children;
}
