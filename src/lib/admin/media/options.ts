/** Nome de uma fotografia no painel: a legenda, que é opcional. */
export function photoLabel(alt: string, fallback = "Fotografia sem legenda"): string {
  return alt.trim() || fallback;
}

/** Fotografia tal como aparece nas escolhas do painel; `alt` é a legenda. */
export type PhotoOption = { id: string; alt: string; thumbUrl: string | null };

export const CAPTION_HINT = "Aparece junto da fotografia e é lida a quem não a pode ver.";
