import { z } from "@/lib/zod";
import {
  bodyField,
  firstErrors,
  optionalId,
  parseIntent,
  readFields,
  scheduleIso,
  titleField,
  type Intent,
} from "@/lib/admin/content-form";
import { optionalText } from "@/lib/admin/fields";

export const PAGE_FIELDS = [
  "title",
  "summary",
  "body",
  "cover_media_id",
  "seo_title",
  "seo_description",
  "schedule_date",
  "schedule_time",
] as const;

export type PageValues = Record<(typeof PAGE_FIELDS)[number], string>;

export const pageSchema = z.object({
  title: titleField,
  summary: optionalText(300, "O resumo tem no máximo 300 caracteres."),
  body: bodyField,
  cover_media_id: optionalId("Escolha outra fotografia."),
  seo_title: optionalText(70, "O título para pesquisa tem no máximo 70 caracteres."),
  seo_description: optionalText(160, "A descrição para pesquisa tem no máximo 160 caracteres."),
});

export type PageData = z.output<typeof pageSchema>;

export type PageParse =
  | { ok: true; intent: Intent; data: PageData; scheduleIso: string | null; values: PageValues }
  | { ok: false; intent: Intent; fieldErrors: Record<string, string>; values: PageValues };

export function parsePageForm(fd: FormData): PageParse {
  const intent = parseIntent(fd);
  const values = readFields(fd, PAGE_FIELDS);
  const parsed = pageSchema.safeParse(values);
  const schedule = scheduleIso(intent, values.schedule_date, values.schedule_time);
  const fieldErrors = parsed.success ? {} : firstErrors(parsed.error);
  if (!schedule.ok) fieldErrors.schedule_date = schedule.error;
  if (!parsed.success || !schedule.ok) return { ok: false, intent, fieldErrors, values };
  return { ok: true, intent, data: parsed.data, scheduleIso: schedule.iso, values };
}
