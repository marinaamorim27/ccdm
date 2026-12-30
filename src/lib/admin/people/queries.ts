import "server-only";
import { escapeLike } from "@/lib/admin/list";
import type { PhotoOption } from "@/lib/admin/media/options";
import { toOptions, type MediaRow } from "@/lib/admin/media/queries";
import type { Db } from "@/lib/admin/media/types";

const NOT_PUBLIC = " (não aparece no site)";

type RoleRows = {
  board: { person_id: string; position: string; term_label: string }[];
  staff: { person_id: string; role_label: string; activity: { name: string } | null }[];
};

async function readRoles(supabase: Db, personId: string | null): Promise<RoleRows> {
  let board = supabase.from("board_members").select("person_id, position, term_label");
  let staff = supabase
    .from("activity_staff")
    .select("person_id, role_label, activity:activities!activity_staff_activity_id_fkey(name)");
  if (personId) {
    board = board.eq("person_id", personId);
    staff = staff.eq("person_id", personId);
  }
  const [boardResult, staffResult] = await Promise.all([
    board.order("sort_order"),
    staff.order("sort_order"),
  ]);
  if (boardResult.error || staffResult.error)
    throw new Error("Não foi possível ler as funções das pessoas.");
  return {
    board: boardResult.data ?? [],
    staff: (staffResult.data ?? []) as unknown as RoleRows["staff"],
  };
}

function rolesByPerson({ board, staff }: RoleRows): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (id: string, label: string) => out.set(id, [...(out.get(id) ?? []), label]);
  for (const row of board) add(row.person_id, `Direção: ${row.position} (${row.term_label})`);
  for (const row of staff)
    add(row.person_id, `Responsável de ${row.activity?.name ?? "atividade"}: ${row.role_label}`);
  return out;
}

/** Onde a pessoa aparece (direção, responsável de atividades). */
export async function findPersonRoles(supabase: Db, id: string): Promise<string[]> {
  return rolesByPerson(await readRoles(supabase, id)).get(id) ?? [];
}

export type PersonListItem = {
  id: string;
  name: string;
  isPublic: boolean;
  photo: PhotoOption | null;
  roles: string[];
};

export async function listPeopleAdmin(supabase: Db, q: string): Promise<PersonListItem[]> {
  let query = supabase
    .from("people")
    .select(
      "id, name, is_public, photo:media!people_photo_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants)",
    )
    .order("name");
  if (q) query = query.ilike("name", `%${escapeLike(q)}%`);
  const [{ data, error }, roles] = await Promise.all([query, readRoles(supabase, null)]);
  if (error) throw new Error("Não foi possível ler as pessoas.");
  const byPerson = rolesByPerson(roles);
  const rows = (data ?? []) as unknown as {
    id: string;
    name: string;
    is_public: boolean;
    photo: MediaRow | null;
  }[];
  const photos = await toOptions(
    supabase,
    rows.flatMap((row) => (row.photo ? [row.photo] : [])),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    isPublic: row.is_public,
    photo: photos.find((photo) => photo.id === row.photo?.id) ?? null,
    roles: byPerson.get(row.id) ?? [],
  }));
}

export type PersonEditable = {
  id: string;
  name: string;
  bio: string;
  isPublic: boolean;
  photo: PhotoOption | null;
};

export async function getPersonAdmin(supabase: Db, id: string): Promise<PersonEditable | null> {
  const { data, error } = await supabase
    .from("people")
    .select(
      "id, name, bio, is_public, photo:media!people_photo_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a pessoa.");
  if (!data) return null;
  const photoRow = (data as unknown as { photo: MediaRow | null }).photo;
  const [photo] = photoRow ? await toOptions(supabase, [photoRow]) : [];
  return {
    id: data.id,
    name: data.name,
    bio: data.bio ?? "",
    isPublic: data.is_public,
    photo: photo ?? null,
  };
}

/** Pessoas para escolher como responsável ou membro da direção. */
export async function personOptions(supabase: Db): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase.from("people").select("id, name, is_public").order("name");
  if (error) throw new Error("Não foi possível ler as pessoas.");
  return (data ?? []).map((row) => ({
    value: row.id,
    label: row.is_public ? row.name : `${row.name}${NOT_PUBLIC}`,
  }));
}
