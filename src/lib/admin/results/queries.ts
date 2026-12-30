import "server-only";
import { ADMIN_PER_PAGE } from "@/lib/admin/list";
import type { Db } from "@/lib/admin/media/types";
import type { ResultValues } from "@/lib/admin/results/schema";
import { displayStatus, type ContentStatus, type DisplayStatus } from "@/lib/admin/status";
import { hasMinRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import { formatResult, VENUE_LABEL, type MatchVenue } from "@/lib/data/results";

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

export type OptionGroup = { label: string; options: { value: string; label: string }[] };

/** Equipas agrupadas por atividade; as inativas ficam no fim de cada grupo. */
export async function teamOptionGroups(supabase: Db): Promise<OptionGroup[]> {
  const { data, error } = await supabase
    .from("teams")
    .select("id, name, is_active, activity:activities!teams_activity_id_fkey(name, sort_order)")
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Não foi possível ler as equipas.");
  type Row = {
    id: string;
    name: string;
    is_active: boolean;
    activity: { name: string; sort_order: number } | null;
  };
  const groups = new Map<string, { order: number; active: Row[]; inactive: Row[] }>();
  for (const row of (data ?? []) as unknown as Row[]) {
    const label = row.activity?.name ?? "";
    const group = groups.get(label) ?? {
      order: row.activity?.sort_order ?? 0,
      active: [],
      inactive: [],
    };
    (row.is_active ? group.active : group.inactive).push(row);
    groups.set(label, group);
  }
  return [...groups]
    .sort(([a, x], [b, y]) => x.order - y.order || a.localeCompare(b, "pt"))
    .map(([label, group]) => ({
      label,
      options: [
        ...group.active.map((row) => ({ value: row.id, label: row.name })),
        ...group.inactive.map((row) => ({ value: row.id, label: `${row.name} (inativa)` })),
      ],
    }));
}

export type ResultListItem = {
  id: string;
  playedOn: string;
  teamName: string;
  activityName: string;
  description: string;
  score: string;
  display: DisplayStatus;
};

/** Resultados para a lista do painel, do mais recente para o mais antigo. */
export async function listResultsAdmin(
  supabase: Db,
  { activityId, page }: { activityId: string | null; page: number },
): Promise<{ items: ResultListItem[]; totalPages: number }> {
  const from = (page - 1) * ADMIN_PER_PAGE;
  let query = supabase
    .from("results")
    .select(
      `id, played_on, opponent, venue, score_for, score_against, result_text, status, published_at,
       team:teams!results_team_id_fkey!inner(name, activity_id, activity:activities!teams_activity_id_fkey(name))`,
      { count: "exact" },
    )
    .order("played_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + ADMIN_PER_PAGE - 1);
  if (activityId) query = query.eq("team.activity_id", activityId);
  const { data, count, error } = await query;
  if (error) throw new Error("Não foi possível ler os resultados.");
  type Row = {
    id: string;
    played_on: string;
    opponent: string | null;
    venue: MatchVenue | null;
    score_for: number | null;
    score_against: number | null;
    result_text: string | null;
    status: ContentStatus;
    published_at: string | null;
    team: { name: string; activity: { name: string } | null };
  };
  const now = new Date();
  return {
    items: ((data ?? []) as unknown as Row[]).map((row) => ({
      id: row.id,
      playedOn: row.played_on,
      teamName: row.team.name,
      activityName: row.team.activity?.name ?? "",
      description:
        row.score_for !== null
          ? [
              row.opponent ? `contra ${row.opponent}` : null,
              row.venue ? VENUE_LABEL[row.venue] : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : "Classificação",
      score: formatResult({
        scoreFor: row.score_for,
        scoreAgainst: row.score_against,
        resultText: row.result_text,
      }),
      display: displayStatus(row.status, row.published_at, now),
    })),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / ADMIN_PER_PAGE)),
  };
}

export type ResultEditable = {
  id: string;
  values: ResultValues;
  status: ContentStatus;
  display: DisplayStatus;
  canDelete: boolean;
};

export async function getResultAdmin(
  supabase: Db,
  session: StaffSession,
  id: string,
): Promise<ResultEditable | null> {
  const { data, error } = await supabase
    .from("results")
    .select(
      "id, team_id, played_on, opponent, venue, score_for, score_against, result_text, competition, notes, status, published_at, created_by",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler o resultado.");
  if (!data) return null;
  const isGame = data.score_for !== null;
  return {
    id: data.id,
    values: {
      team_id: data.team_id,
      played_on: data.played_on,
      kind: isGame ? "jogo" : "classificacao",
      opponent: data.opponent ?? "",
      venue: data.venue ?? "",
      score_for: data.score_for === null ? "" : String(data.score_for),
      score_against: data.score_against === null ? "" : String(data.score_against),
      result_text: data.result_text ?? "",
      competition: data.competition ?? "",
      notes: data.notes ?? "",
    },
    status: data.status,
    display: displayStatus(data.status, data.published_at, new Date()),
    canDelete: hasMinRole(session.role, "direcao") || data.created_by === session.id,
  };
}

/** Atividades com equipas, para o filtro da lista. */
export async function resultActivityOptions(
  supabase: Db,
): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase
    .from("activities")
    .select("id, name, teams!inner(id)")
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Não foi possível ler as atividades.");
  return (data ?? []).map((row) => ({ value: row.id, label: row.name }));
}
