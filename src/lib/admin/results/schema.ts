import { z } from "@/lib/zod";
import { firstErrors, readFields } from "@/lib/admin/content-form";
import { optionalText, requiredId } from "@/lib/admin/fields";
import { parseSimpleIntent, type SimpleIntent } from "@/lib/admin/schedules/schema";

export const RESULT_FIELDS = [
  "team_id",
  "played_on",
  "kind",
  "opponent",
  "venue",
  "score_for",
  "score_against",
  "result_text",
  "competition",
  "notes",
] as const;
export type ResultValues = Record<(typeof RESULT_FIELDS)[number], string>;

type ResultRow = {
  team_id: string;
  played_on: string;
  opponent: string | null;
  venue: "casa" | "fora" | "neutro" | null;
  score_for: number | null;
  score_against: number | null;
  result_text: string | null;
  competition: string | null;
  notes: string | null;
};

const BOTH_SCORES = "Escreva os dois resultados.";

const score = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{1,3}$/.test(value), {
    error: "Escreva um número entre 0 e 999.",
  })
  .transform((value) => (value === "" ? null : Number(value)));

export const resultSchema = z
  .object({
    team_id: requiredId("Escolha a equipa."),
    played_on: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Escolha a data." }),
    kind: z.enum(["jogo", "classificacao"], { error: "Escolha o tipo de resultado." }),
    opponent: optionalText(150, "O adversário tem no máximo 150 caracteres."),
    venue: z
      .string()
      .trim()
      .transform((value) => value || null)
      .pipe(
        z.enum(["casa", "fora", "neutro"], { error: "Escolha Casa, Fora ou Neutro." }).nullable(),
      ),
    score_for: score,
    score_against: score,
    result_text: optionalText(300, "A classificação tem no máximo 300 caracteres."),
    competition: optionalText(150, "A competição tem no máximo 150 caracteres."),
    notes: optionalText(1000, "As notas têm no máximo 1000 caracteres."),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "jogo") {
      if (value.score_for === null)
        ctx.addIssue({ code: "custom", path: ["score_for"], message: BOTH_SCORES });
      if (value.score_against === null)
        ctx.addIssue({ code: "custom", path: ["score_against"], message: BOTH_SCORES });
    } else if (!value.result_text) {
      ctx.addIssue({ code: "custom", path: ["result_text"], message: "Escreva a classificação." });
    }
  })
  // Cada tipo guarda só os seus campos (a base de dados exige marcador completo ou texto).
  .transform(({ kind, ...value }): ResultRow =>
    kind === "jogo"
      ? { ...value, result_text: null }
      : { ...value, score_for: null, score_against: null, venue: null, opponent: null },
  );

export type ResultData = z.output<typeof resultSchema>;

export type ResultParse =
  | { ok: true; intent: SimpleIntent; data: ResultData; values: ResultValues }
  | { ok: false; fieldErrors: Record<string, string>; values: ResultValues };

export function parseResultForm(fd: FormData): ResultParse {
  const values = readFields(fd, RESULT_FIELDS);
  const intent = parseSimpleIntent(fd);
  if (!intent) return { ok: false, fieldErrors: { form: "Pedido inválido." }, values };
  const parsed = resultSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: firstErrors(parsed.error), values };
  return { ok: true, intent, data: parsed.data, values };
}
