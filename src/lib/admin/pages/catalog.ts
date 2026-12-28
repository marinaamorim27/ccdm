import type { DisplayStatus } from "@/lib/admin/status";

/**
 * As páginas institucionais que o site usa. São fixas: o painel não cria
 * páginas novas (decisão do desenho da parte 4). Os nomes e o "onde aparece"
 * são textos de interface; o conteúdo vem da base de dados.
 */
export type PageKey = "historia" | "missao" | "instalacoes" | "privacidade" | "apresentacao";

export const PAGE_CATALOG: readonly { key: PageKey; name: string; where: string }[] = [
  { key: "historia", name: "História", where: "Sobre o CCDM" },
  { key: "missao", name: "Missão", where: "Sobre o CCDM" },
  { key: "instalacoes", name: "Instalações", where: "Sobre o CCDM" },
  { key: "privacidade", name: "Política de privacidade", where: "Página «Privacidade»" },
  {
    key: "apresentacao",
    name: "Apresentação",
    where: "Página inicial (resumo e fotografia), quando não há eventos nem notícias",
  },
];

export function isPageKey(value: unknown): value is PageKey {
  return PAGE_CATALOG.some((page) => page.key === value);
}

const PUBLIC_PATH: Record<PageKey, string> = {
  historia: "/sobre#historia",
  missao: "/sobre#missao",
  instalacoes: "/sobre#instalacoes",
  privacidade: "/privacidade",
  apresentacao: "/",
};

export function pagePublicPath(key: PageKey): string {
  return PUBLIC_PATH[key];
}

const STATUS_LABEL: Record<DisplayStatus, string> = {
  publicado: "Publicada",
  agendado: "Agendada",
  rascunho: "Rascunho",
  retirado: "Retirada do site",
};

/** Estado de uma página; `null` quando ainda não foi escrita. */
export function pageStatusLabel(display: DisplayStatus | null): string {
  return display ? STATUS_LABEL[display] : "Ainda não escrita";
}
