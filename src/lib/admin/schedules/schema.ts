import { z } from "@/lib/zod";
import { firstErrors, optionalId, readFields } from "@/lib/admin/content-form";
import { optionalText } from "@/lib/admin/fields";

export const SCHEDULE_FIELDS = [
  "weekday",
  "start_time",
  "end_time",
  "team_id",
  "location_id",
  "notes",
  "valid_from",
  "valid_until",
] as const;
export type ScheduleValues = Record<(typeof SCHEDULE_FIELDS)[number], string>;

/** Horários e resultados: publicados ou em rascunho, nunca agendados. */
export type SimpleIntent = "save" | "publish" | "unpublish";

export function parseSimpleIntent(fd: FormData): SimpleIntent | null {
  const value = fd.get("intent") ?? "save";
  return value === "save" || value === "publish" || value === "unpublish" ? value : null;
}

const time = (message: string) =>
  z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: message });

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    error: "Escolha uma data válida.",
  })
  .transform((value) => value || null);

export const scheduleSchema = z
  .object({
    weekday: z.coerce
      .number({ error: "Escolha o dia." })
      .int({ error: "Escolha o dia." })
      .min(1, { error: "Escolha o dia." })
      .max(7, { error: "Escolha o dia." }),
    start_time: time("Escreva a hora de início (por exemplo, 18:30)."),
    end_time: time("Escreva a hora de fim (por exemplo, 20:00)."),
    team_id: optionalId("Escolha uma equipa da lista."),
    location_id: optionalId("Escolha um local da lista."),
    notes: optionalText(300, "As notas têm no máximo 300 caracteres."),
    valid_from: optionalDate,
    valid_until: optionalDate,
  })
  .superRefine((value, ctx) => {
    if (value.end_time <= value.start_time)
      ctx.addIssue({
        code: "custom",
        path: ["end_time"],
        message: "O fim tem de ser depois do início.",
      });
    if (value.valid_from && value.valid_until && value.valid_until < value.valid_from)
      ctx.addIssue({
        code: "custom",
        path: ["valid_until"],
        message: "«Válido até» não pode ser antes de «A partir de».",
      });
  });

export type ScheduleData = z.output<typeof scheduleSchema>;

export type ScheduleParse =
  | { ok: true; intent: SimpleIntent; data: ScheduleData; values: ScheduleValues }
  | { ok: false; fieldErrors: Record<string, string>; values: ScheduleValues };

export function parseScheduleForm(fd: FormData): ScheduleParse {
  const values = readFields(fd, SCHEDULE_FIELDS);
  const intent = parseSimpleIntent(fd);
  if (!intent) return { ok: false, fieldErrors: { form: "Pedido inválido." }, values };
  const parsed = scheduleSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: firstErrors(parsed.error), values };
  return { ok: true, intent, data: parsed.data, values };
}
