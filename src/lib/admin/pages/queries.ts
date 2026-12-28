import "server-only";
import type { PhotoOption } from "@/lib/admin/media/options";
import { toOptions } from "@/lib/admin/media/queries";
import type { Db } from "@/lib/admin/media/types";
import { PAGE_CATALOG, type PageKey } from "@/lib/admin/pages/catalog";
import type { PageValues } from "@/lib/admin/pages/schema";
import { displayStatus, type DisplayStatus } from "@/lib/admin/status";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { parseRichText, type RichTextDoc } from "@/lib/richtext/schema";

export type PageListItem = {
  key: PageKey;
  name: string;
  where: string;
  /** `null` quando a página ainda não foi escrita. */
  display: DisplayStatus | null;
};

/** As cinco páginas do catálogo, sempre, com o estado de cada uma. */
export async function listPagesAdmin(supabase: Db): Promise<PageListItem[]> {
  const { data, error } = await supabase.from("pages").select("key, status, published_at");
  if (error) throw new Error("Não foi possível ler as páginas.");
  const now = new Date();
  return PAGE_CATALOG.map((entry) => {
    const row = data?.find((page) => page.key === entry.key);
    return { ...entry, display: row ? displayStatus(row.status, row.published_at, now) : null };
  });
}

export type PageEditable = {
  key: PageKey;
  exists: boolean;
  values: PageValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  publishedLabel: string | null;
};

const EMPTY_DOC: RichTextDoc = { type: "doc", content: [] };

export async function getPageAdmin(supabase: Db, key: PageKey): Promise<PageEditable> {
  const { data, error } = await supabase
    .from("pages")
    .select(
      "title, summary, body, seo_title, seo_description, status, published_at, cover:media!pages_cover_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants)",
    )
    .eq("key", key)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a página.");
  const name = PAGE_CATALOG.find((page) => page.key === key)!.name;
  const blank = { schedule_date: "", schedule_time: "", body: "" };
  if (!data) {
    return {
      key,
      exists: false,
      values: {
        ...blank,
        title: name,
        summary: "",
        cover_media_id: "",
        seo_title: "",
        seo_description: "",
      },
      body: EMPTY_DOC,
      cover: null,
      display: null,
      publishedLabel: null,
    };
  }
  const body = parseRichText(data.body);
  const [cover] = data.cover ? await toOptions(supabase, [data.cover]) : [];
  return {
    key,
    exists: true,
    values: {
      ...blank,
      title: data.title,
      summary: data.summary ?? "",
      cover_media_id: cover?.id ?? "",
      seo_title: data.seo_title ?? "",
      seo_description: data.seo_description ?? "",
    },
    body: body.ok ? body.doc : EMPTY_DOC,
    cover: cover ?? null,
    display: displayStatus(data.status, data.published_at, new Date()),
    publishedLabel: data.published_at
      ? `${formatNewsDate(data.published_at)}, ${isoToLisbonInput(data.published_at).time}`
      : null,
  };
}
