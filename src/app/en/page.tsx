import { redirect } from "next/navigation";

/** /en opens the English shop, like / opens the Russian one. */
export default function HomeEn() {
  redirect("/en/app");
}
