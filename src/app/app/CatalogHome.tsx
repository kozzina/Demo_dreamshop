"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { DreamSlug } from "@/domain/catalog";
import type { DreamBlurb } from "@/shared/contract";
import { DreamCard } from "@/ui/components/DreamCard";
import { Icon } from "@/ui/components/Icon";
import { CONTENT } from "@/ui/content";
import { typo } from "@/ui/format";
import { useContent, useHref, useLang, useText } from "@/ui/lang";
import { findMood, MOODS } from "@/ui/moods";
import { useShop } from "@/ui/shop-context";
import { useAssistant } from "@/ui/assistant";
import styles from "./home.module.css";

const SKELETON_CARDS = 4;
/** The shop's best seller (knowledge base, 2.2): the «tonight» suggestion on the home screen. */
const TONIGHT_PICK: DreamSlug = "childhood-sea";

const subscribeNever = () => () => {};
/** The greeting depends on the buyer's clock, so it is only known in the browser. */
function useGreeting(): string {
  const lang = useLang();
  const fallback = useText().hello;
  return useSyncExternalStore(subscribeNever, () => CONTENT[lang].greeting(new Date().getHours()), () => fallback);
}

export function CatalogHome({ blurbs }: { blurbs: Record<DreamSlug, DreamBlurb> }) {
  const { catalog, ready } = useShop();
  const { openAssistant } = useAssistant();
  const router = useRouter();
  const pathname = usePathname();
  const mood = findMood(useSearchParams().get("mood"));
  const hello = useGreeting();
  const lang = useLang();
  const t = useText().home;
  const { demoFictional } = useText();
  const content = useContent();
  const href = useHref();
  // Sold-out dreams go last: the buyer sees what can be ordered first.
  const dreams = catalog.filter((dream) => mood.slugs.includes(dream.slug)).sort((a, b) => Number(a.inStock === 0) - Number(b.inStock === 0));
  const showFeatured = mood.id === "all";
  // Wide cards: the first one on the full list, and a last one left alone in its row.
  const isWide = (i: number) => (showFeatured && i === 0) || (i === dreams.length - 1 && (dreams.length - (showFeatured ? 1 : 0)) % 2 === 1);
  const pick = catalog.find((dream) => dream.slug === TONIGHT_PICK);

  const chooseMood = (id: string) => router.replace(id === "all" ? pathname : `${pathname}?mood=${id}`, { scroll: false });

  return (
    <>
      <header className={styles.header}>
        <span className={styles.brand}>
          <span className={styles.logo}>
            <Icon name="moon" size={18} />
          </span>
          Dream Shop
        </span>
        <span className={styles.demo}>{demoFictional}</span>
      </header>

      <section className={styles.hero} aria-labelledby="home-title">
        <p className={styles.hello}>{hello}</p>
        <h1 id="home-title" className={styles.title}>
          {t.titleTop}
          <br />
          {t.titleBottom}
        </h1>
      </section>

      <div className={styles.features}>
        <button type="button" className={styles.assistantCard} onClick={openAssistant}>
          <span className={styles.featureIcon}>
            <Icon name="sparkle" size={22} />
          </span>
          <span className={styles.featureTitle}>{t.pickWithSonya}</span>
          <span className={styles.featureText}>{typo(t.pickWithSonyaText, lang)}</span>
          <span className={styles.featureAction}>{t.start}</span>
        </button>
        <Link href={href("/app/sets")} className={styles.smallCard}>
          <span className={styles.featureIcon}>
            <Icon name="layers" size={20} />
          </span>
          <span className={styles.featureTitle}>{t.setsTitle}</span>
          <span className={styles.featureText}>{t.setsText(content.sets.length)}</span>
          <Icon name="arrow" size={18} />
        </Link>
        <Link href={href(`/app/dream/${TONIGHT_PICK}`)} className={styles.smallCard}>
          <span className={styles.featureIcon}>
            <Icon name="moon" size={20} />
          </span>
          <span className={styles.featureTitle}>{t.bestseller}</span>
          <span className={styles.featureText}>{pick ? `${pick.name[lang]}, ${pick.price}` : t.bestsellerFallback}</span>
          <Icon name="arrow" size={18} />
        </Link>
      </div>

      <div className={styles.sectionHead}>
        <h2>{t.occasions}</h2>
      </div>
      <div className={styles.chips} role="group" aria-label={t.occasionsLabel}>
        {MOODS.map((m) => (
          <button key={m.id} type="button" className={styles.chip} aria-pressed={m.id === mood.id} onClick={() => chooseMood(m.id)}>
            {m.label[lang]}
          </button>
        ))}
      </div>

      <div className={styles.sectionHead}>
        <h2>{mood.id === "all" ? t.allDreams : mood.label[lang]}</h2>
        {ready && <span>{t.inCatalog(dreams.length)}</span>}
      </div>
      <ul className={styles.grid} aria-busy={!ready}>
        {!ready &&
          Array.from({ length: SKELETON_CARDS }, (_, i) => (
            <li key={i} className={styles.skeleton} aria-hidden />
          ))}
        {dreams.map((dream, i) => (
          <li key={dream.slug} className={isWide(i) ? styles.wide : undefined}>
            <DreamCard dream={dream} blurb={blurbs[dream.slug]} variant={isWide(i) ? "featured" : "grid"} index={i} />
          </li>
        ))}
      </ul>
      {!ready && (
        <p className="visually-hidden" role="status">
          {t.loading}
        </p>
      )}

      <section className={styles.about} aria-labelledby="about-title">
        <p className={styles.aboutEyebrow}>{t.about}</p>
        <h2 id="about-title">{content.motto}</h2>
        <p>{typo(content.story, lang)}</p>
        <ul>
          {content.principles.map((principle) => (
            <li key={principle}>
              <Icon name="shield" size={18} />
              {principle}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
