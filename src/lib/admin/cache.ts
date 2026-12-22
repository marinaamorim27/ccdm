import "server-only";
import { updateTag } from "next/cache";

/** Etiquetas do site público que mostram fotografias (ver src/lib/data/public.ts). */
export const MEDIA_DEPENDENT_TAGS = ["news", "events", "activities", "galleries", "pages", "board"];

/** Atualiza já as páginas do site que usam estas etiquetas (só em Server Actions). */
export function refreshTags(...tags: string[]): void {
  for (const tag of new Set(tags)) updateTag(tag);
}
