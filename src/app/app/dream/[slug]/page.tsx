import { CATALOG } from "@/domain/catalog";
import { DreamScreen } from "@/ui/screens/DreamScreen";

export const generateStaticParams = () => CATALOG.map((dream) => ({ slug: dream.slug }));

export default function DreamPage({ params }: PageProps<"/app/dream/[slug]">) {
  return <DreamScreen params={params} lang="ru" />;
}
