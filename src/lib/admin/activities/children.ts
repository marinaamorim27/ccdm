import "server-only";
import { refreshTags } from "@/lib/admin/cache";
import type { Db } from "@/lib/admin/media/types";

export const activityPath = (activityId: string) => `/admin/atividades/${activityId}`;

/**
 * Atualiza a página da atividade no site depois de mudar equipas, horários,
 * responsáveis ou resultados. O endereço é lido com a sessão do utilizador.
 */
export async function refreshActivity(supabase: Db, activityId: string): Promise<void> {
  const { data } = await supabase
    .from("activities")
    .select("slug")
    .eq("id", activityId)
    .maybeSingle();
  refreshTags("activities", ...(data ? [`activity:${data.slug}`] : []));
}

/** A que atividade pertence uma linha (equipa, horário, responsável ou separador)? */
export async function parentActivity(
  supabase: Db,
  table: "teams" | "schedules" | "activity_staff" | "activity_sections",
  id: string,
): Promise<string | null> {
  const { data } = await supabase.from(table).select("activity_id").eq("id", id).maybeSingle();
  return data?.activity_id ?? null;
}
