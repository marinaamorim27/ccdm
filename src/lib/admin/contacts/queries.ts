import "server-only";
import type { ContactKind } from "@/lib/admin/contacts/schema";
import type { Db } from "@/lib/admin/media/types";

export type ContactRow = {
  id: string;
  kind: ContactKind;
  label: string;
  value: string;
  url: string | null;
  is_public: boolean;
};

/** Todos os contactos, pela ordem do site (os escondidos também). */
export async function listContactsAdmin(supabase: Db): Promise<ContactRow[]> {
  const { data, error } = await supabase
    .from("contact_information")
    .select("id, kind, label, value, url, is_public")
    .order("sort_order")
    .order("label");
  if (error) throw new Error("Não foi possível ler os contactos.");
  return data ?? [];
}
