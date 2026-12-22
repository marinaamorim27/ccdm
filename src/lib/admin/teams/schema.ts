import { z } from "@/lib/zod";
import { checkbox, optionalText, parseWith, requiredText } from "@/lib/admin/fields";

export const TEAM_FIELDS = [
  "name",
  "age_group",
  "season",
  "competition",
  "notes",
  "is_active",
] as const;
export type TeamValues = Record<(typeof TEAM_FIELDS)[number], string>;

export const teamSchema = z.object({
  name: requiredText(120, "Escreva o nome.", "O nome tem no máximo 120 caracteres."),
  age_group: optionalText(60, "O escalão tem no máximo 60 caracteres."),
  season: optionalText(20, "A época tem no máximo 20 caracteres."),
  competition: optionalText(150, "A competição tem no máximo 150 caracteres."),
  notes: optionalText(1000, "As notas têm no máximo 1000 caracteres."),
  is_active: checkbox,
});

export function parseTeamForm(fd: FormData) {
  return parseWith(teamSchema, fd, TEAM_FIELDS);
}
