import "server-only";
import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";

/** Etiquetas do site público que mostram fotografias (ver src/lib/data/public.ts). */
export const MEDIA_DEPENDENT_TAGS = ["news", "events", "activities", "galleries", "pages", "board"];

/** Tempo para acabar de gerar uma página que já estava a meio quando se gravou. */
const IN_FLIGHT_MS = 2_000;

/**
 * Atualiza já as páginas do site que usam estas etiquetas (só em Server Actions).
 *
 * O Next data uma página pelo fim da geração, e não pelo início. Se ela estava a
 * ser gerada quando se gravou, fica com os dados antigos mas passa por mais nova
 * do que a gravação. Por isso volta-se a atualizar pouco depois, já com a
 * resposta enviada: quem gravou não espera.
 */
export function refreshTags(...tags: string[]): void {
  const unique = new Set(tags);
  for (const tag of unique) updateTag(tag);
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, IN_FLIGHT_MS));
    for (const tag of unique) revalidateTag(tag, { expire: 0 });
  });
}
