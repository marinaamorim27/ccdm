import { z } from "@/lib/zod";
import { OPERATING_STATUS_LABEL } from "@/lib/activities/status";
import {
  bodyField,
  excerptField,
  firstErrors,
  optionalId,
  parseIntent,
  readFields,
  scheduleIso,
  slugField,
  type Intent,
} from "@/lib/admin/content-form";
import { requiredText } from "@/lib/admin/fields";
import type { RadioCardOption } from "@/components/admin/radio-cards";

export const ACTIVITY_FIELDS = [
  "name",
  "category",
  "operating_status",
  "summary",
  "body",
  "location_id",
  "cover_media_id",
  "slug",
  "schedule_date",
  "schedule_time",
] as const;
export type ActivityValues = Record<(typeof ACTIVITY_FIELDS)[number], string>;

export const OPERATING_OPTIONS: RadioCardOption[] = [
  { value: "ativa", label: OPERATING_STATUS_LABEL.ativa, help: "Está a funcionar." },
  {
    value: "planeada",
    label: OPERATING_STATUS_LABEL.planeada,
    help: "Ainda não começou. O site mostra-a como planeada.",
  },
  { value: "suspensa", label: OPERATING_STATUS_LABEL.suspensa, help: "Parou temporariamente." },
  {
    value: "inativa",
    label: OPERATING_STATUS_LABEL.inativa,
    help: "Deixou de existir. Fica no histórico.",
  },
];

export const activitySchema = z.object({
  name: requiredText(120, "Escreva o nome.", "O nome tem no máximo 120 caracteres."),
  category: z.enum(["desporto", "cultura", "outro"], { error: "Escolha a categoria." }),
  operating_status: z.enum(["ativa", "planeada", "suspensa", "inativa"], {
    error: "Escolha o estado.",
  }),
  summary: excerptField,
  body: bodyField,
  location_id: optionalId("Escolha um local da lista."),
  cover_media_id: optionalId("Escolha outra fotografia."),
  slug: slugField,
});

export type ActivityData = z.output<typeof activitySchema>;

export type ActivityParse =
  | {
      ok: true;
      intent: Intent;
      data: ActivityData;
      scheduleIso: string | null;
      values: ActivityValues;
    }
  | { ok: false; intent: Intent; fieldErrors: Record<string, string>; values: ActivityValues };

export function parseActivityForm(fd: FormData): ActivityParse {
  const intent = parseIntent(fd);
  const values = readFields(fd, ACTIVITY_FIELDS);
  const parsed = activitySchema.safeParse(values);
  const schedule = scheduleIso(intent, values.schedule_date, values.schedule_time);
  const fieldErrors = parsed.success ? {} : firstErrors(parsed.error);
  if (!schedule.ok) fieldErrors.schedule_date = schedule.error;
  if (!parsed.success || !schedule.ok) return { ok: false, intent, fieldErrors, values };
  return { ok: true, intent, data: parsed.data, scheduleIso: schedule.iso, values };
}
