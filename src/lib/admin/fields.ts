import { z } from "@/lib/zod";
import { firstErrors, readFields } from "@/lib/admin/content-form";

/** Texto obrigatório, sem espaços nas pontas. */
export const requiredText = (max: number, empty: string, tooLong: string) =>
  z.string().trim().min(1, { error: empty }).max(max, { error: tooLong });

/** Texto opcional: vazio fica `null`. */
export const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, { error: tooLong })
    .transform((value) => value || null);

/** Identificador obrigatório escolhido numa lista. */
export const requiredId = (message: string) =>
  z
    .string()
    .trim()
    .pipe(z.uuid({ error: message }));

/** Caixa de seleção: só "on" conta como marcada. */
export const checkbox = z.string().transform((value) => value === "on");

export type FormParse<D, K extends string> =
  | { ok: true; data: D; values: Record<K, string> }
  | { ok: false; fieldErrors: Record<string, string>; values: Record<K, string> };

/** Lê os campos do formulário e valida-os; os valores escritos voltam sempre. */
export function parseWith<S extends z.ZodType, K extends string>(
  schema: S,
  fd: FormData,
  keys: readonly K[],
): FormParse<z.output<S>, K> {
  const values = readFields(fd, keys);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: firstErrors(parsed.error), values };
  return { ok: true, data: parsed.data, values };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Lê um identificador de um campo do formulário (`null` se faltar ou não for válido). */
export function readUuid(fd: FormData, key = "id"): string | null {
  const value = fd.get(key);
  return isUuid(value) ? value : null;
}

/** Estado de um formulário simples (sem publicação). */
export type EntityFormState<V> =
  | { status: "idle" }
  | { status: "saved"; message: string; values: V }
  | { status: "error"; message: string; fieldErrors: Record<string, string>; values: V };

export const CHECK_FIELDS = "Reveja os campos assinalados.";
