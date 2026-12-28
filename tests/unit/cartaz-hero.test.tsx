import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CartazHero } from "@/components/home/cartaz/cartaz-hero";
import type { EventSummary, HomeFeatured, NewsSummary } from "@/lib/data/types";

const event = {
  slug: "treino",
  title: "Treino",
  startsAt: "2026-12-28T18:30:00Z",
  allDay: false,
} as EventSummary;
const news = {
  slug: "vitoria",
  title: "Vitória",
  publishedAt: "2026-12-20T10:00:00Z",
} as NewsSummary;

describe("CartazHero", () => {
  it("o título é o mesmo com evento, com notícia ou sem nada", () => {
    const cases: HomeFeatured[] = [
      { kind: "event", item: event },
      { kind: "news", item: news },
      { kind: "intro", text: null },
    ];
    for (const featured of cases) {
      const html = renderToStaticMarkup(<CartazHero featured={featured} />);
      expect(html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]).toBe(
        "Centro Cultural e Desportivo de Macieira",
      );
    }
  });
});
