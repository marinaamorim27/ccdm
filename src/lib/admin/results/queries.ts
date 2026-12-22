import "server-only";
import type { Db } from "@/lib/admin/media/types";

/**
 * Há resultados registados? Eliminar uma atividade ou equipa apagaria os seus
 * resultados em cascata, por isso a eliminação é recusada enquanto houver.
 */
export async function hasResults(
  supabase: Db,
  target: { activityId: string } | { teamId: string },
): Promise<boolean> {
  let teamIds: string[];
  if ("teamId" in target) {
    teamIds = [target.teamId];
  } else {
    const { data, error } = await supabase
      .from("teams")
      .select("id")
      .eq("activity_id", target.activityId);
    if (error) throw new Error("Não foi possível verificar os resultados.");
    teamIds = (data ?? []).map((row) => row.id);
  }
  if (teamIds.length === 0) return false;
  const { count, error } = await supabase
    .from("results")
    .select("id", { count: "exact", head: true })
    .in("team_id", teamIds);
  if (error) throw new Error("Não foi possível verificar os resultados.");
  return (count ?? 0) > 0;
}
