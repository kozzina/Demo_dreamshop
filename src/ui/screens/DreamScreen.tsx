import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { coverPath, findDream } from "@/domain/catalog";
import { formatUsd } from "@/domain/money";
import { dreamBlurbs, dreamDetails } from "@/server/knowledge";
import { localePath, type Lang } from "@/shared/lang";
import { StockFact } from "@/app/app/dream/[slug]/StockFact";
import styles from "@/app/app/dream/[slug]/dream.module.css";
import { BuyBar } from "../components/BuyBar";
import { Icon } from "../components/Icon";
import { SimilarDreams } from "../components/SimilarDreams";
import { CONTENT } from "../content";
import { minutesLabel, typo } from "../format";
import { TEXT } from "../text";

/**
 * Dream page: every text comes from the knowledge base, stock and cart from the API.
 * The back link is the shared shell; everything that depends on the slug streams in behind Suspense.
 */
export function DreamScreen({ params, lang }: { params: Promise<{ slug: string }>; lang: Lang }) {
  const t = TEXT[lang];
  return (
    <article className={styles.dream}>
      <div className={styles.overlay}>
        <Link href={localePath(lang, "/app")} className={styles.round} aria-label={t.dream.back}>
          <Icon name="back" size={20} />
        </Link>
        <span className={styles.demo}>{t.demo}</span>
      </div>
      <Suspense fallback={<div className={styles.cover} aria-hidden />}>
        <DreamDetails params={params} lang={lang} />
      </Suspense>
    </article>
  );
}

async function DreamDetails({ params, lang }: { params: Promise<{ slug: string }>; lang: Lang }) {
  const { slug } = await params;
  const dream = findDream(slug);
  const details = dream && dreamDetails(dream.slug, lang);
  const t = TEXT[lang].dream;
  const principles = CONTENT[lang].principles;
  if (!dream || !details) notFound();
  const feelings = details.feelings?.replace(/\.$/, "").split(/,\s*/) ?? [];

  return (
    <>
      <div className={styles.cover}>
        <Image src={coverPath(dream.slug)} alt="" fill sizes="(max-width: 640px) 100vw, 640px" preload loading="eager" />
      </div>

      <div className={styles.intro}>
        <p className={styles.genre}>{dream.genre[lang]}</p>
        <h1 className={styles.name}>{typo(dream.name[lang], lang)}</h1>
        {details.mood.length > 0 && (
          <ul className={styles.moods} aria-label={t.moodLabel}>
            {details.mood.map((mood) => (
              <li key={mood}>{mood}</li>
            ))}
          </ul>
        )}
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>{t.lasts}</dt>
          <dd>{dream.wholeNight ? t.allNight : minutesLabel(dream.minutes, lang)}</dd>
        </div>
        <div>
          <dt>{t.age}</dt>
          <dd>{dream.age}</dd>
        </div>
        <StockFact slug={dream.slug} />
      </dl>

      <blockquote className={styles.teaser}>{typo(details.teaser, lang)}</blockquote>

      {details.scenes.length > 0 && (
        <section className={styles.section}>
          <h2>{dream.wholeNight ? t.inside : t.howItGoes}</h2>
          <ol className={styles.scenes}>
            {details.scenes.map((scene) => (
              <li key={scene}>{typo(scene, lang)}</li>
            ))}
          </ol>
        </section>
      )}

      {feelings.length > 0 && (
        <section className={styles.section}>
          <h2>{t.feelings}</h2>
          <ul className={styles.feelings}>
            {feelings.map((feeling) => (
              <li key={feeling}>{feeling}</li>
            ))}
          </ul>
        </section>
      )}

      {(details.goodFor || details.notFor) && (
        <section className={styles.fit}>
          {details.goodFor && (
            <div className={styles.fitCard}>
              <h2>
                <Icon name="check" size={18} />
                {t.goodFor}
              </h2>
              <p>{typo(details.goodFor, lang)}</p>
            </div>
          )}
          {details.notFor && (
            <div className={styles.fitCard} data-kind="not">
              <h2>
                <Icon name="close" size={16} />
                {t.notFor}
              </h2>
              <p>{typo(details.notFor, lang)}</p>
            </div>
          )}
        </section>
      )}

      {details.notes && (
        <section className={styles.section}>
          <h2>{t.goodToKnow}</h2>
          <p className={styles.notes}>{typo(details.notes, lang)}</p>
        </section>
      )}

      <ul className={styles.promise} aria-label={t.promiseLabel}>
        {principles.map((principle) => (
          <li key={principle}>
            <Icon name="shield" size={18} />
            {principle}
          </li>
        ))}
      </ul>

      <SimilarDreams slug={dream.slug} blurbs={dreamBlurbs(lang)} />

      <BuyBar slug={dream.slug} name={dream.name[lang]} price={formatUsd(dream.price)} />
    </>
  );
}
