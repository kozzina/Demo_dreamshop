import { CATALOG, type DreamSlug } from "@/domain/catalog";

/** Catalogue occasions, from the «Подбор по запросу» table of the knowledge base. */
export interface Mood {
  id: string;
  label: { ru: string; en: string };
  slugs: readonly DreamSlug[];
}

const ALL = CATALOG.map((dream) => dream.slug);

export const MOODS: readonly Mood[] = [
  { id: "all", label: { ru: "Все", en: "All" }, slugs: ALL },
  { id: "calm", label: { ru: "Спокойное", en: "Calm" }, slugs: ["no-alarm-sleep", "forest-cabin", "childhood-sea"] },
  { id: "adventure", label: { ru: "Приключение", en: "Adventure" }, slugs: ["flight-over-city", "space-walk"] },
  { id: "cosy", label: { ru: "Уют", en: "Cozy" }, slugs: ["cat-cafe", "forest-cabin", "library-night", "first-snow"] },
  { id: "inspiration", label: { ru: "Вдохновение", en: "Inspiration" }, slugs: ["mountain-dawn", "space-walk"] },
  { id: "big-day", label: { ru: "Перед важным днём", en: "Before a big day" }, slugs: ["exam-passed", "no-alarm-sleep"] },
  { id: "mystery", label: { ru: "Загадка", en: "Mystery" }, slugs: ["library-night"] },
  { id: "kids", label: { ru: "Ребёнку", en: "For kids" }, slugs: CATALOG.filter((dream) => dream.age !== "12+").map((dream) => dream.slug) },
  { id: "budget", label: { ru: "Недорого", en: "Under $6" }, slugs: ["exam-passed", "cat-cafe"] },
];

export const findMood = (id: string | null): Mood => MOODS.find((mood) => mood.id === id) ?? MOODS[0];

/** Dreams that share an occasion with this one (age and budget filters say nothing about the feel). */
export function similarDreams(slug: DreamSlug, limit = 3): DreamSlug[] {
  const feelMoods = MOODS.filter((mood) => !["all", "kids", "budget"].includes(mood.id) && mood.slugs.includes(slug));
  const similar = new Set(feelMoods.flatMap((mood) => mood.slugs).filter((other) => other !== slug));
  return [...similar].slice(0, limit);
}
