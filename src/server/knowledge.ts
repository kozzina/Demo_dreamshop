import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { CATALOG, type DreamSlug } from "@/domain/catalog";
import type { DreamBlurb } from "@/shared/contract";
import type { Lang } from "@/shared/lang";

/**
 * content/knowledge.md is the single source of the shop's texts: the mini app shows dream
 * descriptions from it, and the assistant answers from it. Edit the document — both follow.
 * content/knowledge.en.md is its English adaptation with the same structure.
 */
const KNOWLEDGE_FILE: Record<Lang, string> = { ru: "knowledge.md", en: "knowledge.en.md" };

const cache = new Map<Lang, string>();
export function knowledgeText(lang: Lang = "ru"): string {
  let text = cache.get(lang);
  if (text === undefined) {
    text = readFileSync(path.join(process.cwd(), "content", KNOWLEDGE_FILE[lang]), "utf8");
    cache.set(lang, text);
  }
  return text;
}

export interface DreamDetails {
  teaser: string;
  /** «лёгкость, свобода, восторг» from the dream's first line. */
  mood: string[];
  scenes: string[];
  feelings?: string;
  goodFor?: string;
  notFor?: string;
  notes?: string;
}

/** Bullet fields of a dream section, Russian and English; mood sits on the first line and is read separately. */
const FIELDS: Record<string, Exclude<keyof DreamDetails, "mood">> = {
  "Тизер": "teaser",
  "Сюжет по сценам": "scenes",
  "Что внутри": "scenes",
  "Ощущения": "feelings",
  "Подходит": "goodFor",
  "Не подходит": "notFor",
  "Нюансы": "notes",
  "Teaser": "teaser",
  "Scenes": "scenes",
  "What’s inside": "scenes",
  "Feelings": "feelings",
  "Good for": "goodFor",
  "Not for": "notFor",
  "Notes": "notes",
};

/** Parses one «### 2.x» section of the catalogue: bullet lines of the form «- **Field:** value». */
export function parseDreamSection(section: string): DreamDetails {
  const mood = section.match(/\*\*(?:Настроение|Mood):\*\* ([^\n]+)/)?.[1] ?? "";
  const details: DreamDetails = { teaser: "", mood: mood.split(/,\s*/).filter(Boolean), scenes: [] };
  for (const line of section.split("\n")) {
    const match = line.match(/^- \*\*(.+?):\*\* (.+)$/);
    const field = match && FIELDS[match[1]];
    if (!match || !field) continue;
    const value = match[2].replace(/^\*(.+)\*$/, "$1").trim();
    if (field === "scenes") details.scenes = value.split(/\s*→\s*/).map((s) => s.replace(/\.$/, ""));
    else details[field] = value;
  }
  return details;
}

const details = new Map<Lang, Map<string, DreamDetails>>();

export function dreamDetails(slug: DreamSlug, lang: Lang = "ru"): DreamDetails | null {
  let sections = details.get(lang);
  if (!sections) {
    sections = new Map();
    for (const section of knowledgeText(lang).split(/\n(?=### )/)) {
      const slugMatch = section.match(/\*\*slug:\*\* `([a-z-]+)`/);
      if (slugMatch) sections.set(slugMatch[1], parseDreamSection(section));
    }
    details.set(lang, sections);
  }
  return sections.get(slug) ?? null;
}

/** Teaser and mood of every dream, for list cards. */
export function dreamBlurbs(lang: Lang = "ru"): Record<DreamSlug, DreamBlurb> {
  return Object.fromEntries(
    CATALOG.map((dream) => {
      const details = dreamDetails(dream.slug, lang);
      return [dream.slug, { teaser: details?.teaser ?? "", mood: details?.mood ?? [] }];
    }),
  ) as Record<DreamSlug, DreamBlurb>;
}
