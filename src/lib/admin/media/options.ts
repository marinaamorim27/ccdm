/** Fotografia tal como aparece nas escolhas do painel. */
/** Nome de uma fotografia no painel; o texto alternativo é opcional. */
export function photoLabel(alt: string, fallback = "Fotografia sem texto alternativo"): string {
  return alt.trim() || fallback;
}

export type PhotoOption = { id: string; alt: string; thumbUrl: string | null };
