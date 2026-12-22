import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getAccess } from "@/lib/auth/session";
import { LOGIN_PATH } from "@/lib/auth/redirect";
import { isPreviewKind, previewPath, type PreviewKind } from "@/lib/preview/paths";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_KEY = /^[a-z0-9-]{1,60}$/;

const TABLE = { noticia: "news", evento: "events", galeria: "galleries" } as const;

/**
 * Liga a pré-visualização e abre a página pública do conteúdo. Só para a
 * equipa com sessão válida; o endereço de destino é calculado a partir da base
 * de dados (lida com a sessão, sob RLS), nunca de um parâmetro.
 *
 * GET /api/pre-visualizar?tipo=noticia|evento|galeria&id=<uuid>
 * GET /api/pre-visualizar?tipo=pagina&id=<chave da página>
 */
export async function GET(request: NextRequest) {
  const { decision } = await getAccess("editor");
  if (decision.kind !== "ok") redirect(LOGIN_PATH);

  const params = request.nextUrl.searchParams;
  const kind = params.get("tipo");
  const id = params.get("id") ?? "";
  if (!isPreviewKind(kind)) return notFound();

  const path = await findPath(kind, id);
  if (!path) return notFound();

  (await draftMode()).enable();
  redirect(path);
}

async function findPath(kind: PreviewKind, id: string): Promise<string | null> {
  const supabase = await createClient();
  if (kind === "pagina") {
    if (!PAGE_KEY.test(id)) return null;
    const { data } = await supabase.from("pages").select("key").eq("key", id).maybeSingle();
    return data ? previewPath(kind, { key: data.key }) : null;
  }
  if (!UUID.test(id)) return null;
  const { data } = await supabase.from(TABLE[kind]).select("slug").eq("id", id).maybeSingle();
  return data ? previewPath(kind, { slug: data.slug }) : null;
}

function notFound() {
  return new Response("Conteúdo não encontrado.", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
