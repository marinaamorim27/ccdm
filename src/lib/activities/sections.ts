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

/** De onde vem o conteúdo de cada separador, para o painel. */
export const SECTION_SOURCE: Record<SectionKind, string> = {
  pessoas: "As pessoas escrevem-se aqui. Só aparece no site quem autorizou.",
  livros: "Os livros escrevem-se aqui.",
  lista: "A lista escreve-se aqui.",
  classificacao: "O lugar e os pontos escrevem-se aqui, depois de cada jornada.",
  resultados: "Vem de Resultados, no menu do painel.",
  agenda: "Vem de Eventos: mostra os que têm esta atividade escolhida.",
  noticias: "Vem de Notícias: mostra as que têm esta atividade escolhida.",
  equipas: "Os jogadores escrevem-se aqui. Só aparece no site quem autorizou.",
  responsaveis: "Vem dos Responsáveis, mais abaixo nesta página.",
  horarios: "Vem dos Horários, mais abaixo nesta página.",
};

/** Nota de 0 a 10 em português: "8", "7,5". */
export function formatRating(rating: number): string {
  return rating.toLocaleString("pt-PT", { maximumFractionDigits: 1 });
}
