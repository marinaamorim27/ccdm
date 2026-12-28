import { z } from "@/lib/zod";
import { SECTION_KINDS } from "@/lib/activities/sections";
import { checkbox, optionalText, parseWith, requiredText } from "@/lib/admin/fields";

const title = requiredText(
  40,
  "Escreva o nome do separador.",
  "O nome tem no máximo 40 caracteres.",
);

export const SECTION_FIELDS = ["kind", "title", "is_visible"] as const;
export type SectionValues = Record<(typeof SECTION_FIELDS)[number], string>;

export const sectionSchema = z.object({
  kind: z.enum(SECTION_KINDS, { error: "Escolha o que mostrar." }),
  title,
  is_visible: checkbox,
});

export function parseSectionForm(fd: FormData) {
  return parseWith(sectionSchema, fd, SECTION_FIELDS);
}

export const ITEM_FIELDS = [
  "title",
  "detail",
  "date_label",
  "rating",
  "is_next",
  "is_public",
] as const;
export type ItemValues = Record<(typeof ITEM_FIELDS)[number], string>;

const RATING = "A nota vai de 0 a 10, por exemplo 8 ou 7,5.";

export const itemSchema = z.object({
  title: requiredText(200, "Preencha este campo.", "Tem no máximo 200 caracteres."),
  detail: optionalText(300, "Tem no máximo 300 caracteres."),
  date_label: optionalText(60, "Tem no máximo 60 caracteres."),
  rating: z
    .string()
    .trim()
    .regex(/^(?:(?:10(?:[.,]0)?)|(?:\d(?:[.,]\d)?))?$/, { error: RATING })
    .transform((value) => (value ? Number(value.replace(",", ".")) : null)),
  is_next: checkbox,
  is_public: checkbox,
});

export function parseItemForm(fd: FormData) {
  return parseWith(itemSchema, fd, ITEM_FIELDS);
}
