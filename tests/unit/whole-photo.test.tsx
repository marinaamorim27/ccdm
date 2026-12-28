import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageHero } from "@/components/site/page-parts";

const cartaz = { src: "/marca/cartaz.webp", alt: "Cartaz", width: 900, height: 1200 };

describe("fotografia no topo da página", () => {
  it("nas notícias e nos eventos aparece inteira, com a largura limitada pela proporção", () => {
    const html = renderToStaticMarkup(<PageHero title="Notícia" photo={cartaz} photoFit="whole" />);
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).not.toContain("object-cover");
    expect(html).toContain("width:min(100%, calc(var(--altura) * 0.75))");
    expect(html).toContain("[--altura:18rem]");
  });

  it("nas outras páginas continua a preencher a faixa", () => {
    const html = renderToStaticMarkup(<PageHero title="Atividade" photo={cartaz} />);
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).toContain("object-cover");
  });
});
