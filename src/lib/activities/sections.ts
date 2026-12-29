/** Tipos de separador da página de uma atividade (iguais aos da base de dados). */
export const SECTION_KINDS = [
  "pessoas",
  "livros",
  "lista",
  "classificacao",
  "resultados",
  "agenda",
  "noticias",
  "equipas",
  "responsaveis",
  "horarios",
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

/** Separadores com uma lista escrita no próprio separador. */
export const LIST_KINDS = ["equipas", "pessoas", "livros", "lista"] as const;
export type ListKind = (typeof LIST_KINDS)[number];

export function isListKind(kind: SectionKind): kind is ListKind {
  return (LIST_KINDS as readonly string[]).includes(kind);
}

/** Tipos que uma atividade pode ter mais do que uma vez (índice único na base de dados). */
export function isRepeatable(kind: SectionKind): boolean {
  return kind === "pessoas" || kind === "livros" || kind === "lista";
}

/** Listas de pessoas: cada uma só aparece no site com autorização (RGPD). */
export function needsConsent(kind: SectionKind): boolean {
  return kind === "pessoas" || kind === "equipas";
}

export const SECTION_KIND_LABEL: Record<SectionKind, string> = {
  pessoas: "Lista de pessoas (equipa técnica, membros)",
  livros: "Livros lidos, com nota",
  lista: "Lista simples (peças, prémios…)",
  classificacao: "O nosso lugar na classificação",
  resultados: "Resultados",
  agenda: "Agenda desta atividade",
  noticias: "Notícias desta atividade",
  equipas: "Equipa, com os jogadores",
  responsaveis: "Responsáveis",
  horarios: "Horários",
};

/** Tipos com conteúdo próprio: cada um tem o seu separador na página da atividade no painel. */
export type OwnKind = "pessoas" | "livros" | "lista" | "classificacao";

export function hasOwnTab(kind: SectionKind): kind is OwnKind {
  return isRepeatable(kind) || kind === "classificacao";
}

/** De onde vem o conteúdo dos outros separadores, para o painel. */
export const SECTION_SOURCE: Record<Exclude<SectionKind, OwnKind>, string> = {
  resultados: "Vem de Resultados, no menu do painel.",
  agenda: "Vem de Eventos: mostra os que têm esta atividade escolhida.",
  noticias: "Vem de Notícias: mostra as que têm esta atividade escolhida.",
  equipas: "Vem de «Equipa e jogadores», no topo desta página.",
  responsaveis: "Vem de «Responsáveis», no topo desta página.",
  horarios: "Vem de «Horários», no topo desta página.",
};

/** Nota de 0 a 10 em português: "8", "7,5". */
export function formatRating(rating: number): string {
  return rating.toLocaleString("pt-PT", { maximumFractionDigits: 1 });
}
