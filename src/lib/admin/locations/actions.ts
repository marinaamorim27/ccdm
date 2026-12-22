"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshTags } from "@/lib/admin/cache";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { findLocationUses } from "@/lib/admin/locations/queries";
import { parseLocationForm, type LocationValues } from "@/lib/admin/locations/schema";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { createClient } from "@/lib/supabase/server";

export type LocationFormState = EntityFormState<LocationValues>;

/** Cria ou atualiza um local (editores e direção). */
export async function saveLocation(_: LocationFormState, fd: FormData): Promise<LocationFormState> {
  const parsed = parseLocationForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): LocationFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const rawId = fd.get("id");
  const id = readUuid(fd);
  if (rawId && !id) return fail(SAVE_FAILED);

  const supabase = await createClient();
  const result = id
    ? await supabase.from("locations").update(parsed.data).eq("id", id).select("id").maybeSingle()
    : await supabase.from("locations").insert(parsed.data).select("id").single();
  if (result.error || !result.data) return fail(SAVE_FAILED);

  // O nome do local aparece nas páginas das atividades e dos eventos.
  refreshTags("activities", "events");
  if (!id) redirect(`/admin/locais/${result.data.id}?guardado=1`);
  return { status: "saved", message: "Guardado.", values };
}

/** Elimina um local que não esteja a ser usado (só a direção). */
export async function deleteLocation(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const uses = await findLocationUses(supabase, id);
  if (uses.length > 0) {
    return {
      status: "error",
      message: `Este local está a ser usado em: ${uses.map((use) => use.label).join("; ")}. Mude primeiro esses conteúdos.`,
    };
  }
  const { data, error } = await supabase.from("locations").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };

  refreshTags("activities", "events");
  redirect("/admin/locais?eliminado=1");
}
