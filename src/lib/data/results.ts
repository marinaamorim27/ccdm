export type MatchVenue = "casa" | "fora" | "neutro";

export const VENUE_LABEL: Record<MatchVenue, string> = {
  casa: "Casa",
  fora: "Fora",
  neutro: "Neutro",
};

/** Marcador "3–1" (com meia-risca) ou o texto da classificação. */
export function formatResult(r: {
  scoreFor: number | null;
  scoreAgainst: number | null;
  resultText: string | null;
}): string {
  if (r.scoreFor !== null && r.scoreAgainst !== null) return `${r.scoreFor}–${r.scoreAgainst}`;
  return r.resultText ?? "";
}
