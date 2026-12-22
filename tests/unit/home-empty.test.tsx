import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { exampleHome } from "@/app/propostas/dados-exemplo";
import { HomeCartaz } from "@/components/home/cartaz/home-cartaz";

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const empty = { ...exampleHome, events: [], news: [] };

describe("página inicial sem eventos nem notícias", () => {
  for (const [name, Home] of [["Cartaz", HomeCartaz]] as const) {
    it(`${name}: mostra uma frase em vez de um espaço vazio`, () => {
      const html = renderToStaticMarkup(<Home content={empty} />);
      expect(html).toContain("Sem eventos agendados.");
      expect(html).toContain("Sem notícias publicadas.");
    });
  }
});
