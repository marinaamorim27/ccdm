import { z } from "@/lib/zod";
import { optionalText, parseWith, requiredText } from "@/lib/admin/fields";

export const LOCATION_FIELDS = ["name", "address", "maps_url", "notes"] as const;
export type LocationValues = Record<(typeof LOCATION_FIELDS)[number], string>;

export const locationSchema = z.object({
  name: requiredText(150, "Escreva o nome.", "O nome tem no máximo 150 caracteres."),
  address: optionalText(300, "A morada tem no máximo 300 caracteres."),
  maps_url: optionalText(500, "A ligação tem no máximo 500 caracteres.").refine(
    (value) => value === null || /^https:\/\/\S+$/.test(value),
    { error: "Use um endereço que comece por https://." },
  ),
  notes: optionalText(1000, "As notas têm no máximo 1000 caracteres."),
});

export type LocationData = z.output<typeof locationSchema>;

export function parseLocationForm(fd: FormData) {
  return parseWith(locationSchema, fd, LOCATION_FIELDS);
}
