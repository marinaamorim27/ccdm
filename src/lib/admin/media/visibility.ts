import type { Db } from "@/lib/admin/media/types";

export const PRIVATE_BUCKET = "media-private";
export const PUBLIC_BUCKET = "media-public";

type Table =
  | "news"
  | "events"
  | "activities"
  | "programs"
  | "galleries"
  | "pages"
  | "people"
  | "gallery_items"
  | "activity_section_items";

/** Todas as colunas da base de dados que apontam para uma fotografia. */
export const MEDIA_REFERENCES: { table: Table; column: string; label: string }[] = [
  { table: "news", column: "cover_media_id", label: "Notícia" },
  { table: "events", column: "cover_media_id", label: "Evento" },
  { table: "activities", column: "cover_media_id", label: "Atividade" },
  { table: "programs", column: "cover_media_id", label: "Programa" },
  { table: "galleries", column: "cover_media_id", label: "Galeria" },
  { table: "pages", column: "cover_media_id", label: "Página" },
  { table: "people", column: "photo_media_id", label: "Pessoa" },
  { table: "gallery_items", column: "media_id", label: "Galeria" },
  { table: "activity_section_items", column: "photo_media_id", label: "Atividade" },
];

const ADMIN_PATH: Partial<Record<Table, string>> = {
  news: "/admin/noticias",
  events: "/admin/eventos",
  activities: "/admin/atividades",
  people: "/admin/pessoas",
  galleries: "/admin/galerias",
  gallery_items: "/admin/galerias",
  pages: "/admin/paginas",
};

export type MediaUse = {
  table: Table;
  id: string;
  /** Por exemplo "Notícia: Vitória no dérbi". */
  label: string;
  published: boolean;
  href: string | null;
};

/**
 * Uma fotografia é pública quando está usada em algum conteúdo publicado.
 * Um conteúdo agendado conta como publicado (decisão do desenho: a fotografia
 * fica pública no momento em que se agenda).
 */
export function shouldBePublic(uses: { published: boolean }[]): boolean {
  return uses.some((use) => use.published);
}

type Row = {
  id?: string;
  gallery_id?: string;
  title?: string;
  name?: string;
  status?: string;
  is_public?: boolean;
  key?: string;
  section?: { activity_id: string } | null;
  galleries?: { title: string; status: string } | null;
};

/** Onde a fotografia está a ser usada (com a sessão do utilizador). */
export async function findMediaUses(supabase: Db, mediaId: string): Promise<MediaUse[]> {
  const queries = MEDIA_REFERENCES.map(async (ref) => {
    let select = "id, title, status";
    if (ref.table === "activities" || ref.table === "programs") select = "id, name, status";
    if (ref.table === "people") select = "id, name, is_public";
    if (ref.table === "pages") select = "id, key, title, status";
    if (ref.table === "gallery_items") select = "gallery_id, galleries!inner(title, status)";
    if (ref.table === "activity_section_items")
      select = "id, title, is_public, section:activity_sections!inner(activity_id)";
    const { data, error } = await supabase.from(ref.table).select(select).eq(ref.column, mediaId);
    if (error)
      throw new Error(`Não foi possível verificar onde a fotografia é usada (${ref.table}).`);
    return ((data ?? []) as unknown as Row[]).map((row): MediaUse => {
      const id = (row.id ?? row.gallery_id) as string;
      const title = row.title ?? row.name ?? row.galleries?.title ?? "";
      const published =
        ref.table === "people" || ref.table === "activity_section_items"
          ? row.is_public === true
          : (row.status ?? row.galleries?.status) === "published";
      const base = ADMIN_PATH[ref.table];
      return {
        table: ref.table,
        id,
        label: `${ref.label}: ${title}`,
        published,
        href: row.section
          ? `/admin/atividades/${row.section.activity_id}`
          : base
            ? `${base}/${row.key ?? id}`
            : null,
      };
    });
  });
  return (await Promise.all(queries)).flat();
}

/**
 * Põe cada fotografia no bucket certo: copia para o público quando está usada
 * em conteúdo publicado e retira-a de lá quando deixa de estar. O original no
 * bucket privado nunca é apagado aqui.
 */
export async function syncMediaVisibility(
  supabase: Db,
  mediaIds: (string | null | undefined)[],
): Promise<void> {
  const ids = [...new Set(mediaIds.filter((id): id is string => Boolean(id)))];
  for (const id of ids) {
    const { data: media, error } = await supabase
      .from("media")
      .select("id, bucket, storage_path")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error("Não foi possível ler a fotografia.");
    if (!media) continue;

    const makePublic = shouldBePublic(await findMediaUses(supabase, id));
    const path = media.storage_path;

    if (makePublic && media.bucket !== PUBLIC_BUCKET) {
      const { error: copyError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .copy(path, path, { destinationBucket: PUBLIC_BUCKET });
      if (copyError && !/exist/i.test(copyError.message)) {
        throw new Error("Não foi possível publicar a fotografia.");
      }
      const { error: updateError } = await supabase
        .from("media")
        .update({ bucket: PUBLIC_BUCKET, is_public: true })
        .eq("id", id);
      if (updateError) throw new Error("Não foi possível publicar a fotografia.");
    } else if (!makePublic && media.bucket === PUBLIC_BUCKET) {
      // Primeiro a linha (o site deixa de a mostrar), depois o ficheiro.
      const { error: updateError } = await supabase
        .from("media")
        .update({ bucket: PRIVATE_BUCKET, is_public: false })
        .eq("id", id);
      if (updateError) throw new Error("Não foi possível retirar a fotografia do site.");
      const { error: removeError } = await supabase.storage.from(PUBLIC_BUCKET).remove([path]);
      if (removeError) throw new Error("Não foi possível retirar a fotografia do site.");
    }
  }
}
