import { z } from "@/lib/zod";
import { lisbonInputToIso } from "@/lib/format/dates";
import { slugify, SLUG_MAX } from "@/lib/admin/slug";
import type { ContentStatus } from "@/lib/admin/status";
import { parseRichText, type RichTextDoc } from "@/lib/richtext/schema";

export { DELETE_DENIED, SESSION_EXPIRED } from "@/lib/admin/messages";

/** Botão carregado no formulário de um conteúdo. */
export type Intent = "save" | "publish" | "schedule" | "unpublish";
const INTENTS: readonly Intent[] = ["save", "publish", "schedule", "unpublish"];

export function parseIntent(fd: FormData): Intent {
  const value = fd.get("intent");
  return INTENTS.includes(value as Intent) ? (value as Intent) : "save";
}

const SAVED_MESSAGE: Record<Intent, string> = {
  save: "Guardado",
  publish: "Publicado",
  schedule: "Agendado",
  unpublish: "Retirado do site",
};

/** Endereço da lista para onde se volta depois de gravar, com a confirmação a mostrar. */
export function savedPath(listPath: string, intent: Intent, query: Record<string, string> = {}) {
  return `${listPath}?${new URLSearchParams({ ...query, guardado: intent })}`;
}

/** Confirmação a mostrar na lista, a partir de ?guardado=...; null se não houver. */
export function savedNotice(value: string | string[] | undefined): string | null {
  return INTENTS.includes(value as Intent) ? `${SAVED_MESSAGE[value as Intent]}.` : null;
}

// Quando grava com sucesso, a ação redireciona para a lista: não há estado "saved".
export type ContentFormState<V> =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors: Record<string, string>; values: V };

type Publication = { status: ContentStatus; published_at: string | null };

/**
 * Alteração de estado pedida por cada botão.
 * - Guardar não mexe no estado.
 * - Publicar mantém a data de uma publicação anterior (a base de dados põe
 *   `now()` quando não há data); um conteúdo agendado passa a publicado já.
 * - Agendar usa a data escolhida (no passado publica com essa data).
 * - Retirar do site passa a rascunho e mantém a data, para se saber que já
 *   esteve publicado.
 */
export function publicationPatch(
  intent: Intent,
  current: Publication | null,
  scheduleIso: string | null,
  now: Date,
): Partial<Publication> {
  switch (intent) {
    case "save":
      return {};
    case "unpublish":
      return { status: "draft" };
    case "schedule":
      if (!scheduleIso) throw new Error("Agendar exige data.");
      return { status: "published", published_at: scheduleIso };
    case "publish": {
      const previous = current?.published_at ?? null;
      const future = previous !== null && new Date(previous).getTime() > now.getTime();
      return { status: "published", published_at: future ? now.toISOString() : previous };
    }
  }
}

// ---------------------------------------------------------------------------
// Peças de validação partilhadas pelos formulários de conteúdos
// ---------------------------------------------------------------------------

/** Lê os campos de texto do formulário (o que não for texto fica vazio). */
export function readFields<K extends string>(fd: FormData, keys: readonly K[]): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const key of keys) {
    const value = fd.get(key);
    out[key] = typeof value === "string" ? value : "";
  }
  return out;
}

export function firstErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export const titleField = z
  .string()
  .trim()
  .min(1, { error: "Escreva o título." })
  .max(200, { error: "O título tem no máximo 200 caracteres." });

export const excerptField = z
  .string()
  .trim()
  .max(300, { error: "O resumo tem no máximo 300 caracteres." })
  .transform((value) => value || null);

/** Identificador opcional (campo vazio = sem escolha). */
export const optionalId = (message: string) =>
  z
    .string()
    .trim()
    .transform((value) => value || null)
    .pipe(z.uuid({ error: message }).nullable());

export const slugField = z
  .string()
  .trim()
  .max(SLUG_MAX, { error: `O endereço tem no máximo ${SLUG_MAX} caracteres.` })
  .refine((value) => value === "" || slugify(value) === value, {
    error:
      "Use só letras minúsculas sem acentos, números e hífenes (por exemplo: torneio-de-natal).",
  })
  .transform((value) => value || null);

export const bodyField = z.string().transform((value, ctx): RichTextDoc => {
  const parsed = parseRichText(value);
  if (!parsed.ok) {
    ctx.addIssue({ code: "custom", message: parsed.error });
    return z.NEVER;
  }
  return parsed.doc;
});

/** Data e hora de agendamento (hora de Lisboa), obrigatórias só para agendar. */
export function scheduleIso(
  intent: Intent,
  date: string,
  time: string,
): { ok: true; iso: string | null } | { ok: false; error: string } {
  if (intent !== "schedule") return { ok: true, iso: null };
  if (!date || !time) return { ok: false, error: "Escolha a data e a hora." };
  const iso = lisbonInputToIso(date, time);
  return iso ? { ok: true, iso } : { ok: false, error: "A data ou a hora não são válidas." };
}
