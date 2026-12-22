export type Direction = "up" | "down";

/**
 * Nova ordem depois de subir ou descer `id`. Devolve `null` quando não há nada
 * a fazer (id desconhecido, ou já no limite da lista).
 */
export function reorder(ids: string[], id: string, direction: Direction): string[] | null {
  const index = ids.indexOf(id);
  if (index === -1) return null;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Valores de `sort_order` em dezenas (10, 20, 30…), que também corrigem repetidos. */
export function orderValues(ids: string[]): { id: string; sort_order: number }[] {
  return ids.map((id, index) => ({ id, sort_order: (index + 1) * 10 }));
}

export function parseDirection(value: FormDataEntryValue | null): Direction | null {
  return value === "up" || value === "down" ? value : null;
}
