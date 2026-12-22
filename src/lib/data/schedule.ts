/**
 * Como mostrar um horário no site, a partir das datas de validade (AAAA-MM-DD)
 * e do dia de hoje em Lisboa. Um horário que só começa mais tarde aparece com
 * "A partir de …", para não parecer que já está em vigor.
 */
export function scheduleVisibility(
  validFrom: string | null,
  validUntil: string | null,
  today: string,
): "hidden" | "current" | "upcoming" {
  if (validUntil && validUntil < today) return "hidden";
  if (validFrom && validFrom > today) return "upcoming";
  return "current";
}
