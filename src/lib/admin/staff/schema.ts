import { z } from "@/lib/zod";
import { parseWith, requiredId, requiredText } from "@/lib/admin/fields";

export const STAFF_FIELDS = ["person_id", "role_label"] as const;
export type StaffValues = Record<(typeof STAFF_FIELDS)[number], string>;

export const staffSchema = z.object({
  person_id: requiredId("Escolha a pessoa."),
  role_label: requiredText(100, "Escreva a função.", "A função tem no máximo 100 caracteres."),
});

export function parseStaffForm(fd: FormData) {
  return parseWith(staffSchema, fd, STAFF_FIELDS);
}
