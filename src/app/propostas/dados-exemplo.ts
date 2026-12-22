import type { HomeContent, Photo } from "@/components/home/types";

/*
 * CONTEÚDOS DE EXEMPLO, só para as propostas visuais da Fase 3.
 * Não são informação do clube: datas, locais, textos e contactos são
 * fictícios e estão marcados como exemplo. As fotografias são reais e
 * a direção autorizou a sua publicação (22/12/2026).
 */
const fotos = {
  futebol22: {
    src: "/propostas/fotos/futebol-22.webp",
    srcSmall: "/propostas/fotos/futebol-22-800.webp",
    alt: "Jogador do CCDM com o número 22 controla a bola perante um adversário, num relvado sintético.",
    width: 1600,
    height: 1068,
  },
  futebolLance: {
    src: "/propostas/fotos/futebol-lance.webp",
    srcSmall: "/propostas/fotos/futebol-lance-800.webp",
    alt: "Jogadores do CCDM e da equipa adversária olham para a bola no ar durante um jogo.",
    width: 1066,
    height: 1600,
  },
  tenisDeMesa: {
    src: "/propostas/fotos/tenis-de-mesa.webp",
    srcSmall: "/propostas/fotos/tenis-de-mesa-800.webp",
    alt: "Três praticantes de ténis de mesa com a t-shirt do CCDM, de raquete na mão, a sorrir.",
    width: 1500,
    height: 2000,
  },
} satisfies Record<string, Photo>;

export const exampleHome: HomeContent = {
  featured: {
    kind: "event",
    item: {
      slug: "jogo-exemplo",
      title: "CCDM recebe adversário a confirmar (exemplo)",
      startsAt: "2027-01-17T15:00:00Z",
      place: "Campo de jogos (exemplo)",
      activityName: "Futebol sénior",
    },
    text: "Texto de apresentação do jogo, escrito pela direção no painel (exemplo).",
    photo: fotos.futebol22,
  },
  activities: [
    {
      slug: "futebol-senior",
      name: "Futebol sénior",
      category: "desporto",
      operatingStatus: "ativa",
      summary: "Resumo da atividade escrito pela direção (exemplo).",
      photo: fotos.futebolLance,
    },
    {
      slug: "tenis-de-mesa",
      name: "Ténis de mesa",
      category: "desporto",
      operatingStatus: "ativa",
      summary: "Resumo da atividade escrito pela direção (exemplo).",
      photo: fotos.tenisDeMesa,
    },
    {
      slug: "teatro",
      name: "Teatro",
      category: "cultura",
      operatingStatus: "ativa",
      summary: "Resumo da atividade escrito pela direção (exemplo).",
    },
    {
      slug: "atletismo",
      name: "Atletismo",
      category: "desporto",
      operatingStatus: "planeada",
      summary: "Atividade em preparação: ainda sem treinos (exemplo).",
    },
    {
      slug: "futsal",
      name: "Futsal",
      category: "desporto",
      operatingStatus: "planeada",
      summary: "Atividade em preparação: ainda sem treinos (exemplo).",
    },
  ],
  events: [
    {
      slug: "jogo-exemplo",
      title: "CCDM recebe adversário a confirmar (exemplo)",
      startsAt: "2027-01-17T15:00:00Z",
      place: "Campo de jogos (exemplo)",
      activityName: "Futebol sénior",
    },
    {
      slug: "ensaio-aberto-exemplo",
      title: "Ensaio aberto do grupo de teatro (exemplo)",
      startsAt: "2027-01-23T21:30:00Z",
      place: "Sede (exemplo)",
      activityName: "Teatro",
    },
    {
      slug: "torneio-exemplo",
      title: "Torneio de ténis de mesa (exemplo)",
      startsAt: "2027-02-06T00:00:00Z",
      place: null,
      activityName: "Ténis de mesa",
    },
  ],
  news: [
    {
      slug: "noticia-longa-exemplo",
      title:
        "Título de notícia propositadamente longo para confirmar que a composição aguenta textos extensos sem partir (exemplo)",
      excerpt: "Primeiras linhas da notícia, que a direção escreve no painel (exemplo).",
      publishedAt: "2026-12-14T10:00:00Z",
      photo: fotos.tenisDeMesa,
    },
    {
      slug: "noticia-curta-exemplo",
      title: "Notícia curta (exemplo)",
      excerpt: "Primeiras linhas da notícia (exemplo).",
      publishedAt: "2026-12-02T10:00:00Z",
    },
    {
      slug: "outra-noticia-exemplo",
      title: "Outra notícia do clube (exemplo)",
      excerpt: null,
      publishedAt: "2026-11-20T10:00:00Z",
    },
  ],
  membership: {
    title: "Ser sócio",
    text: "Faça o pedido de adesão. A direção entra em contacto para explicar as quotas e os próximos passos.",
    href: "/contactos?assunto=socio",
    action: "Pedir adesão",
  },
  contacts: [
    { label: "Email", value: "email@exemplo.pt", href: "mailto:email@exemplo.pt" },
    { label: "Telefone", value: "000 000 000 (exemplo)" },
    { label: "Sede", value: "Morada da sede (exemplo)" },
  ],
};
