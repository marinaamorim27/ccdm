import { z } from "@/lib/zod";
import { optionalId } from "@/lib/admin/content-form";
import { checkbox, optionalText, parseWith, requiredText } from "@/lib/admin/fields";

export const PERSON_FIELDS = ["name", "bio", "photo_media_id", "is_public"] as const;
export type PersonValues = Record<(typeof PERSON_FIELDS)[number], string>;

export const personSchema = z.object({
  name: requiredText(150, "Escreva o nome.", "O nome tem no máximo 150 caracteres."),
  bio: optionalText(2000, "A nota biográfica tem no máximo 2000 caracteres."),
  photo_media_id: optionalId("Escolha outra fotografia."),
  is_public: checkbox,
});

export function parsePersonForm(fd: FormData) {
  return parseWith(personSchema, fd, PERSON_FIELDS);
}
