import { z } from "@/lib/zod";
import {
  firstErrors,
  optionalId,
  parseIntent,
  readFields,
  scheduleIso,
  slugField,
  titleField,
  type Intent,
} from "@/lib/admin/content-form";
import { optionalText } from "@/lib/admin/fields";

export const GALLERY_FIELDS = [
  "title",
  "slug",
  "taken_on",
  "description",
  "activity_id",
  "event_id",
  "seo_title",
  "seo_description",
  "schedule_date",
  "schedule_time",
] as const;

export type GalleryValues = Record<(typeof GALLERY_FIELDS)[number], string>;

export const takenOnField = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    error: "Escolha uma data válida.",
  })
  .transform((value) => value || null);

export const galleryDescriptionField = optionalText(
  1000,
  "A descrição tem no máximo 1000 caracteres.",
);

export const gallerySchema = z.object({
  title: titleField,
  slug: slugField,
  taken_on: takenOnField,
  description: galleryDescriptionField,
  activity_id: optionalId("Escolha uma atividade da lista."),
  event_id: optionalId("Escolha um evento da lista."),
  seo_title: optionalText(70, "O título para pesquisa tem no máximo 70 caracteres."),
  seo_description: optionalText(160, "A descrição para pesquisa tem no máximo 160 caracteres."),
});

export type GalleryData = z.output<typeof gallerySchema>;

export type GalleryParse =
  | {
      ok: true;
      intent: Intent;
      data: GalleryData;
      scheduleIso: string | null;
      values: GalleryValues;
    }
  | { ok: false; intent: Intent; fieldErrors: Record<string, string>; values: GalleryValues };

export function parseGalleryForm(fd: FormData): GalleryParse {
  const intent = parseIntent(fd);
  const values = readFields(fd, GALLERY_FIELDS);
  const parsed = gallerySchema.safeParse(values);
  const schedule = scheduleIso(intent, values.schedule_date, values.schedule_time);
  const fieldErrors = parsed.success ? {} : firstErrors(parsed.error);
  if (!schedule.ok) fieldErrors.schedule_date = schedule.error;
  if (!parsed.success || !schedule.ok) return { ok: false, intent, fieldErrors, values };
  return { ok: true, intent, data: parsed.data, scheduleIso: schedule.iso, values };
}
