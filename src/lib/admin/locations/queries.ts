import "server-only";
import type { Db } from "@/lib/admin/media/types";

export type LocationRow = {
  id: string;
  name: string;
  address: string | null;
  maps_url: string | null;
  notes: string | null;
};

export async function listLocationsAdmin(supabase: Db): Promise<LocationRow[]> {
  const { data, error } = await supabase
    .from("locations")
    .select("id, name, address, maps_url, notes")
    .order("name");
  if (error) throw new Error("Não foi possível ler os locais.");
  return data ?? [];
}

export async function getLocationAdmin(supabase: Db, id: string): Promise<LocationRow | null> {
  const { data, error } = await supabase
    .from("locations")
    .select("id, name, address, maps_url, notes")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler o local.");
  return data;
}

export type LocationUse = { label: string; href: string | null };

/**
 * Onde o local é usado. A base de dados poria estes campos a vazio em
 * silêncio ao eliminar, por isso a eliminação é recusada enquanto houver usos.
 */
export async function findLocationUses(supabase: Db, id: string): Promise<LocationUse[]> {
  const [activities, schedules, events] = await Promise.all([
    supabase.from("activities").select("id, name").eq("location_id", id).order("name"),
    supabase
      .from("schedules")
      .select("activity:activities!schedules_activity_id_fkey(id, name)")
      .eq("location_id", id),
    supabase.from("events").select("id, title").eq("location_id", id).order("title"),
  ]);
  if (activities.error || schedules.error || events.error)
    throw new Error("Não foi possível verificar onde o local é usado.");

  const uses: LocationUse[] = (activities.data ?? []).map((row) => ({
    label: `Atividade: ${row.name}`,
    href: `/admin/atividades/${row.id}`,
  }));
  const seen = new Set<string>();
  for (const row of (schedules.data ?? []) as unknown as {
    activity: { id: string; name: string } | null;
  }[]) {
    if (!row.activity || seen.has(row.activity.id)) continue;
    seen.add(row.activity.id);
    uses.push({
      label: `Horário de ${row.activity.name}`,
      href: `/admin/atividades/${row.activity.id}`,
    });
  }
  for (const row of events.data ?? [])
    uses.push({ label: `Evento: ${row.title}`, href: `/admin/eventos/${row.id}` });
  return uses;
}
