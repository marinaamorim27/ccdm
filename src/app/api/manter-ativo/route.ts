import { isCronAuthorized } from "@/lib/keepalive";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Pedido diário da Vercel (vercel.json → crons): uma leitura mínima à base de
 * dados, para o Supabase gratuito não ser pausado por inatividade (decisão D2).
 * Não devolve dados.
 */
export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const { error } = await createPublicClient()
    .from("activities")
    .select("id", { count: "exact", head: true });
  if (error) {
    console.error("manter-ativo: a leitura falhou", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true });
}
