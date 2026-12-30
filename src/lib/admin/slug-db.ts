import "server-only";
import type { Db } from "@/lib/admin/media/types";
import { slugify, uniqueSlug } from "@/lib/admin/slug";

type SluggedTable = "news" | "events" | "activities" | "galleries";

async function takenSlugs(
  supabase: Db,
  table: SluggedTable,
  base: string,
  excludeId: string | null,
) {
  // `base` só tem letras, números e hífenes: não há carateres especiais do `like`.
  let query = supabase.from(table).select("slug").like("slug", `${base}%`);
  if (excludeId) query = query.neq("id", excludeId);
  const { data, error } = await query;
  if (error) throw new Error("Não foi possível verificar o endereço.");
  return new Set((data ?? []).map((row) => row.slug));
}

/** Endereço livre a partir do título (`…-2`, `…-3` quando já existe). */
export async function slugFromTitle(
  supabase: Db,
  table: SluggedTable,
  title: string,
  fallback: string,
  excludeId: string | null,
): Promise<string> {
  const base = slugify(title) || fallback;
  return uniqueSlug(base, await takenSlugs(supabase, table, base, excludeId));
}

/** Verdadeiro quando outro conteúdo já usa este endereço. */
export async function slugInUse(
  supabase: Db,
  table: SluggedTable,
  slug: string,
  excludeId: string | null,
): Promise<boolean> {
  return (await takenSlugs(supabase, table, slug, excludeId)).has(slug);
}
