import "server-only";
import { draftMode } from "next/headers";
import { getAccess } from "@/lib/auth/session";
import {
  readEvent,
  readGallery,
  readNews,
  readPage,
  type MediaRow,
  type PhotoUrl,
  type Reader,
} from "@/lib/data/public";
import { publicMediaUrl, PUBLIC_BUCKET } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

const PRIVATE_BUCKET = "media-private";
/** As ligações às fotografias privadas valem uma hora. */
const SIGNED_SECONDS = 3600;

/**
 * Pré-visualização ligada (Draft Mode) E sessão da equipa válida. O cookie do
 * Draft Mode sozinho não chega: quem sai do painel volta a ver só o que está
 * publicado.
 */
export async function isPreview(): Promise<boolean> {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return false;
  const { decision } = await getAccess("editor");
  return decision.kind === "ok";
}

/**
 * Leitura com a sessão de quem pré-visualiza: o RLS decide o que se vê
 * (a equipa lê rascunhos). As fotografias privadas recebem ligações assinadas
 * e temporárias; nada passa para o bucket público.
 */
async function previewReader(): Promise<Reader> {
  const db = await createClient();
  return {
    db,
    publishedOnly: false,
    photoUrls: async (rows: MediaRow[]): Promise<PhotoUrl> => {
      const paths = [
        ...new Set(
          rows
            .filter((row): row is NonNullable<MediaRow> => Boolean(row))
            .filter((row) => row.bucket === PRIVATE_BUCKET)
            .map((row) => row.storage_path),
        ),
      ];
      const signed = new Map<string, string>();
      if (paths.length) {
        const { data } = await db.storage
          .from(PRIVATE_BUCKET)
          .createSignedUrls(paths, SIGNED_SECONDS);
        for (const item of data ?? [])
          if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
      }
      return (row) =>
        row.bucket === PUBLIC_BUCKET && row.is_public
          ? publicMediaUrl(row.storage_path)
          : (signed.get(row.storage_path) ?? null);
    },
  };
}

export async function getNewsPreview(slug: string) {
  return readNews(await previewReader(), slug);
}

export async function getEventPreview(slug: string) {
  return readEvent(await previewReader(), slug);
}

export async function getGalleryPreview(slug: string) {
  return readGallery(await previewReader(), slug);
}

export async function getPagePreview(key: string) {
  return readPage(await previewReader(), key);
}
