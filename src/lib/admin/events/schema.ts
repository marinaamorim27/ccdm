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
import { lisbonInputToIso } from "@/lib/format/dates";

export const EVENT_FIELDS = [
  "title",
  "excerpt",
  "body",
  "cover_media_id",
  "activity_id",
  "slug",
  "start_date",
  "start_time",
  "end_date",
  "end_time",
  "all_day",
  "location_id",
  "location_note",
  "is_featured",
  "schedule_date",
  "schedule_time",
] as const;

/** Valores tal como foram escritos (voltam ao formulário quando há erros). */
export type EventValues = Record<(typeof EVENT_FIELDS)[number], string>;

export const eventSchema = z.object({
  title: titleField,
  excerpt: excerptField,
  body: bodyField,
  cover_media_id: optionalId("Escolha outra fotografia."),
  activity_id: optionalId("Escolha uma atividade da lista."),
  location_id: optionalId("Escolha um local da lista."),
  location_note: z
    .string()
    .trim()
    .max(200, { error: "O local tem no máximo 200 caracteres." })
    .transform((value) => value || null),
  slug: slugField,
});

export type EventData = z.output<typeof eventSchema> & {
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  is_featured: boolean;
};

export type EventParse =
  | { ok: true; intent: Intent; data: EventData; scheduleIso: string | null; values: EventValues }
  | { ok: false; intent: Intent; fieldErrors: Record<string, string>; values: EventValues };

/**
 * Datas do evento em hora de Lisboa → UTC.
 * - Dia inteiro: início às 00:00 e fim (se houver) às 23:59 do último dia.
 * - Fim só com data usa a hora do início; fim só com hora é no dia do início.
 */
function eventDates(values: EventValues, allDay: boolean) {
  const errors: Record<string, string> = {};
  const startTime = allDay ? "00:00" : values.start_time;
  if (!values.start_date) errors.start_date = "Escolha a data de início.";
  else if (!startTime) errors.start_time = "Escolha a hora de início.";
  const startsAt =
    errors.start_date || errors.start_time ? null : lisbonInputToIso(values.start_date, startTime);
  if (!errors.start_date && !errors.start_time && !startsAt) {
    errors.start_date = "A data ou a hora de início não são válidas.";
  }

  let endsAt: string | null = null;
  if (startsAt && (values.end_date || values.end_time)) {
    const endDate = values.end_date || values.start_date;
    const endTime = allDay ? "23:59" : values.end_time || startTime;
    endsAt = lisbonInputToIso(endDate, endTime);
    if (!endsAt) errors.end_date = "A data ou a hora de fim não são válidas.";
    else if (new Date(endsAt) < new Date(startsAt)) {
      errors.end_date = "O fim tem de ser depois do início.";
    }
  }
  return { startsAt, endsAt, errors };
}

export function parseEventForm(fd: FormData): EventParse {
  const intent = parseIntent(fd);
  const values = readFields(fd, EVENT_FIELDS);
  const allDay = values.all_day === "on";
  const parsed = eventSchema.safeParse(values);
  const dates = eventDates(values, allDay);
  const schedule = scheduleIso(intent, values.schedule_date, values.schedule_time);
  const fieldErrors = { ...(parsed.success ? {} : firstErrors(parsed.error)), ...dates.errors };
  if (!schedule.ok) fieldErrors.schedule_date = schedule.error;
  if (!parsed.success || !schedule.ok || !dates.startsAt || Object.keys(fieldErrors).length) {
    return { ok: false, intent, fieldErrors, values };
  }
  return {
    ok: true,
    intent,
    data: {
      ...parsed.data,
      starts_at: dates.startsAt,
      ends_at: dates.endsAt,
      all_day: allDay,
      is_featured: values.is_featured === "on",
    },
    scheduleIso: schedule.iso,
    values,
  };
}
