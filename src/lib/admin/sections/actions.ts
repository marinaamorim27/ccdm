"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { needsConsent, type SectionKind } from "@/lib/activities/sections";
import { parentActivity, refreshActivity } from "@/lib/admin/activities/children";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import type { Db } from "@/lib/admin/media/types";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parseDirection } from "@/lib/admin/order";
import { moveRow } from "@/lib/admin/order-db";
import {
  parseItemForm,
  parseSectionForm,
  type ItemValues,
  type SectionValues,
} from "@/lib/admin/sections/schema";
import { lisbonDate } from "@/lib/format/dates";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type SectionFormState = EntityFormState<SectionValues>;
export type ItemFormState = EntityFormState<ItemValues>;

const ITEM_ADDED: Partial<Record<SectionKind, string>> = {
  equipas: "Jogador acrescentado.",
  pessoas: "Pessoa acrescentada.",
  livros: "Livro acrescentado.",
};
const DUPLICATE = "Esta atividade já tem um separador deste tipo.";

/** Acrescenta ou altera um separador (só a direção). O tipo não muda depois de criado. */
export async function saveSection(_: SectionFormState, fd: FormData): Promise<SectionFormState> {
  const parsed = parseSectionForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): SectionFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("direcao");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  const activityId = readUuid(fd, "activity_id");
  if ((fd.get("id") && !id) || (!id && !activityId)) return fail(SAVE_FAILED);

  const supabase = await createClient();
  const { kind, title, is_visible, ...league } = parsed.data;
  if (id) {
    const section = await readSection(supabase, id);
    if (!section) return fail("Este separador já não existe.");
    const standing =
      section.kind === "classificacao"
        ? { ...league, league_updated_on: lisbonDate(new Date()) }
        : {};
    const { data, error } = await supabase
      .from("activity_sections")
      .update({ title, is_visible, ...standing })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) return fail(SAVE_FAILED);
    await refreshActivity(supabase, section.activityId);
    return { status: "saved", message: "Guardado com sucesso.", values };
  }
  const { error } = await supabase
    .from("activity_sections")
    .insert({ kind, title, is_visible, activity_id: activityId!, sort_order: 1_000_000 });
  if (error?.code === "23505") return fail(DUPLICATE, { kind: DUPLICATE });
  if (error) return fail(SAVE_FAILED);
  await refreshActivity(supabase, activityId!);
  return { status: "saved", message: "Separador acrescentado.", values };
}

/** Elimina um separador e a sua lista; os dados de outros sítios ficam (só a direção). */
export async function deleteSection(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const parent = await parentActivity(supabase, "activity_sections", id);
  const photos = await itemPhotos(supabase, "section_id", id);
  const { data, error } = await supabase
    .from("activity_sections")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length || !parent) return { status: "error", message: DELETE_DENIED };
  await syncMediaVisibility(supabase, photos);
  await refreshActivity(supabase, parent);
  return { status: "saved", message: "Separador eliminado." };
}

/** "Subir" e "Descer" nos separadores (só a direção). */
export async function moveSection(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  const supabase = await createClient();
  const parent = id ? await parentActivity(supabase, "activity_sections", id) : null;
  if (!id || !direction || !parent) redirect("/admin/atividades");
  await moveRow(
    supabase,
    "activity_sections",
    { column: "activity_id", value: parent },
    id,
    direction,
  );
  await refreshActivity(supabase, parent);
}

type SectionRef = { id: string; kind: SectionKind; activityId: string };

async function readSection(supabase: Db, id: string): Promise<SectionRef | null> {
  const { data } = await supabase
    .from("activity_sections")
    .select("id, kind, activity_id")
    .eq("id", id)
    .maybeSingle();
  return data
    ? { id: data.id, kind: data.kind as SectionKind, activityId: data.activity_id }
    : null;
}

async function sectionOfItem(supabase: Db, itemId: string): Promise<SectionRef | null> {
  const { data } = await supabase
    .from("activity_section_items")
    .select("section_id")
    .eq("id", itemId)
    .maybeSingle();
  return data ? readSection(supabase, data.section_id) : null;
}

/** Fotografias usadas por um elemento ou por toda a lista de um separador. */
async function itemPhotos(
  supabase: Db,
  column: "id" | "section_id",
  value: string,
): Promise<(string | null)[]> {
  const { data, error } = await supabase
    .from("activity_section_items")
    .select("photo_media_id")
    .eq(column, value);
  if (error) throw new Error("Não foi possível ler as fotografias da lista.");
  return data.map((row) => row.photo_media_id);
}

/** Posição antes do primeiro elemento da lista ("Subir" e "Descer" voltam a dezenas). */
async function topOrder(supabase: Db, sectionId: string): Promise<number> {
  const { data, error } = await supabase
    .from("activity_section_items")
    .select("sort_order")
    .eq("section_id", sectionId)
    .order("sort_order")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a ordem da lista.");
  return data ? data.sort_order - 10 : 0;
}

/** Acrescenta ou altera um elemento de uma lista: pessoa, livro ou outro (só a direção). */
export async function saveSectionItem(_: ItemFormState, fd: FormData): Promise<ItemFormState> {
  const parsed = parseItemForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): ItemFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("direcao");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  const sectionId = readUuid(fd, "section_id");
  if ((fd.get("id") && !id) || (!id && !sectionId)) return fail(SAVE_FAILED);

  const supabase = await createClient();
  const section = id ? await sectionOfItem(supabase, id) : await readSection(supabase, sectionId!);
  if (!section) return fail("Este conteúdo já não existe.");
  const books = section.kind === "livros";
  const people = needsConsent(section.kind);
  const row = {
    ...parsed.data,
    rating: books ? parsed.data.rating : null,
    is_next: books && parsed.data.is_next,
    // Só as pessoas precisam de autorização para aparecer no site.
    is_public: people ? parsed.data.is_public : true,
    photo_media_id: people ? parsed.data.photo_media_id : null,
  };
  if (id) {
    const previous = await itemPhotos(supabase, "id", id);
    const { data, error } = await supabase
      .from("activity_section_items")
      .update(row)
      .eq("id", id)
      .select("id");
    if (error || !data?.length) return fail(SAVE_FAILED);
    // A fotografia é pública só enquanto a pessoa autorizar aparecer no site.
    await syncMediaVisibility(supabase, [...previous, row.photo_media_id]);
    await refreshActivity(supabase, section.activityId);
    return { status: "saved", message: "Guardado com sucesso.", values };
  }
  // O livro mais recente entra no topo; nas outras listas entra no fim.
  const sort_order = books ? await topOrder(supabase, section.id) : 1_000_000;
  const { error } = await supabase
    .from("activity_section_items")
    .insert({ ...row, section_id: section.id, sort_order });
  if (error) return fail(SAVE_FAILED);
  await syncMediaVisibility(supabase, [row.photo_media_id]);
  await refreshActivity(supabase, section.activityId);
  return { status: "saved", message: ITEM_ADDED[section.kind] ?? "Acrescentado à lista.", values };
}

export async function deleteSectionItem(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const section = await sectionOfItem(supabase, id);
  const photos = await itemPhotos(supabase, "id", id);
  const { data, error } = await supabase
    .from("activity_section_items")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length || !section) return { status: "error", message: DELETE_DENIED };
  await syncMediaVisibility(supabase, photos);
  await refreshActivity(supabase, section.activityId);
  return { status: "saved", message: "Eliminado da lista." };
}

/** "Subir" e "Descer" dentro da lista de um separador (só a direção). */
export async function moveSectionItem(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  const supabase = await createClient();
  const section = id ? await sectionOfItem(supabase, id) : null;
  if (!id || !direction || !section) redirect("/admin/atividades");
  await moveRow(
    supabase,
    "activity_section_items",
    { column: "section_id", value: section.id },
    id,
    direction,
  );
  await refreshActivity(supabase, section.activityId);
}
