import { Suspense } from "react";
import { CatalogHome } from "@/app/app/CatalogHome";
import { dreamBlurbs } from "@/server/knowledge";

/** Home and catalogue in English: teasers and moods from the English knowledge base. */
export default function CatalogPageEn() {
  return (
    <Suspense>
      <CatalogHome blurbs={dreamBlurbs("en")} />
    </Suspense>
  );
}
