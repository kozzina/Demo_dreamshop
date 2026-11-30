"use client";

import type { DreamSlug } from "@/domain/catalog";
import { useText } from "@/ui/lang";
import { useShop } from "@/ui/shop-context";

/** Live stock of this buyer's sandbox, as one of the facts under the title. */
export function StockFact({ slug }: { slug: DreamSlug }) {
  const { catalog, ready } = useShop();
  const stock = catalog.find((dream) => dream.slug === slug)?.inStock;
  const t = useText().dream;
  return (
    <div>
      <dt>{t.inStock}</dt>
      <dd>{!ready || stock === undefined ? "…" : stock === 0 ? t.none : t.pieces(stock)}</dd>
    </div>
  );
}
