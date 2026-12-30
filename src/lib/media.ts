import { publicEnv } from "@/lib/env";

export const PUBLIC_BUCKET = "media-public";

/**
 * URL público de um ficheiro do bucket `media-public`. Cada segmento é
 * codificado e os segmentos "." e ".." são descartados, para o caminho nunca
 * sair do bucket.
 */
export function publicMediaUrl(path: string): string {
  const safe = path
    .split("/")
    .filter((segment) => segment !== "" && segment !== "." && segment !== "..")
    .map(encodeURIComponent)
    .join("/");
  return `${publicEnv().NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PUBLIC_BUCKET}/${safe}`;
}
