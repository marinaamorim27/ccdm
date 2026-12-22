import { z } from "@/lib/zod";
import {
  bodyField,
  excerptField,
  firstErrors,
  optionalId,
  parseIntent,
  readFields,
  scheduleIso,
  slugField,
  titleField,
  type Intent,
} from "@/lib/admin/content-form";

export const NEWS_FIELDS = [
  "title",
  "excerpt",
  "body",
  "cover_media_id",
  "activity_id",
  "slug",
  "schedule_date",
  "schedule_time",
] as const;

/** Valores tal como foram escritos (voltam ao formulário quando há erros). */
export type NewsValues = Record<(typeof NEWS_FIELDS)[number], string>;

export const newsSchema = z.object({
  title: titleField,
  excerpt: excerptField,
  body: bodyField,
  cover_media_id: optionalId("Escolha outra fotografia."),
  activity_id: optionalId("Escolha uma atividade da lista."),
  slug: slugField,
});

export type NewsData = z.output<typeof newsSchema>;

export type NewsParse =
  | { ok: true; intent: Intent; data: NewsData; scheduleIso: string | null; values: NewsValues }
  | { ok: false; intent: Intent; fieldErrors: Record<string, string>; values: NewsValues };

export function parseNewsForm(fd: FormData): NewsParse {
  const intent = parseIntent(fd);
  const values = readFields(fd, NEWS_FIELDS);
  const parsed = newsSchema.safeParse(values);
  const schedule = scheduleIso(intent, values.schedule_date, values.schedule_time);
  const fieldErrors = parsed.success ? {} : firstErrors(parsed.error);
  if (!schedule.ok) fieldErrors.schedule_date = schedule.error;
  if (!parsed.success || !schedule.ok) return { ok: false, intent, fieldErrors, values };
  return { ok: true, intent, data: parsed.data, scheduleIso: schedule.iso, values };
}
