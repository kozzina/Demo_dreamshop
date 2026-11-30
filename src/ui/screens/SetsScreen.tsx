import { findDream } from "@/domain/catalog";
import { formatUsd, sum } from "@/domain/money";
import { dreamBlurbs } from "@/server/knowledge";
import type { Lang } from "@/shared/lang";
import { GiftCertificate } from "@/app/app/sets/GiftCertificate";
import { SetCard } from "@/app/app/sets/SetCard";
import styles from "@/app/app/sets/sets.module.css";
import { TopBar } from "../components/TopBar";
import { CONTENT } from "../content";
import { typo } from "../format";
import { TEXT } from "../text";

/** Sets from the knowledge base (section 5): two dreams on two nights, priced as the sum of the dreams. */
export function SetsScreen({ lang }: { lang: Lang }) {
  const blurbs = dreamBlurbs(lang);
  const t = TEXT[lang];
  return (
    <>
      <TopBar title={t.sets.title} back={{ href: "/app", label: t.toCatalog }} />
      <p className={styles.lead}>{typo(t.sets.lead, lang)}</p>
      <ul className={styles.list}>
        {CONTENT[lang].sets.map((set) => (
          <li key={set.id}>
            <SetCard
              set={set}
              total={formatUsd(sum(set.dreams.map((slug) => findDream(slug)!.price)))}
              moods={set.dreams.map((slug) => blurbs[slug].mood[0] ?? "")}
            />
          </li>
        ))}
      </ul>
      <GiftCertificate />
    </>
  );
}
