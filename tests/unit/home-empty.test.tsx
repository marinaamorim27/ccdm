import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HomeCartaz } from "@/components/home/cartaz/home-cartaz";
import type { HomeContent } from "@/lib/data/types";
import { SITE_NAME } from "@/lib/site";

// O componente Image do Next precisa do servidor de imagens; nestes testes basta o <img>.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const empty: HomeContent = {
  featured: { kind: "intro", title: SITE_NAME, text: null },
  activities: [],
  events: [],
  news: [],
  contacts: [],
};

describe("página inicial com a base de dados vazia", () => {
  it("mostra frases em vez de espaços vazios e não inventa conteúdos", () => {
    const html = renderToStaticMarkup(<HomeCartaz content={empty} />);
    expect(html).toContain(`<h1`);
    expect(html).toContain(SITE_NAME);
    expect(html).toContain("Sem atividades publicadas.");
    expect(html).toContain("Sem eventos agendados.");
    expect(html).toContain("Sem notícias publicadas.");
    expect(html).toContain("Informação em preparação.");
    expect(html).toContain('href="/contactos?assunto=socio"');
  });
});
