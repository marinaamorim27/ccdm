import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JsonLd } from "@/components/site/json-ld";
import type { EventDetail, NewsDetail } from "@/lib/data/types";
import { eventJsonLd, newsJsonLd, organizationJsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

const photo = { src: "https://exemplo.pt/capa.webp", alt: "Capa", width: 1600, height: 900 };

describe("pageMetadata", () => {
  it("com imagem: partilha com a imagem grande", () => {
    const meta = pageMetadata({
      title: "Festa",
      description: "Resumo",
      path: "/noticias/festa",
      image: photo,
      type: "article",
    });
    expect(meta.title).toBe("Festa");
    expect(meta.description).toBe("Resumo");
    expect(meta.alternates?.canonical).toBe("/noticias/festa");
    const og = meta.openGraph as { images: { url: string }[]; type: string; locale: string };
    expect(og.images[0].url).toBe(photo.src);
    expect(og.type).toBe("article");
    expect(og.locale).toBe("pt_PT");
    expect((meta.twitter as { card: string }).card).toBe("summary_large_image");
  });

  it("sem imagem: usa o emblema e a partilha pequena", () => {
    const meta = pageMetadata({ title: "Sobre", description: null, path: "/sobre" });
    const og = meta.openGraph as { images: { url: string }[]; type: string };
    expect(og.images[0].url).toBe("/apple-icon.png");
    expect(og.type).toBe("website");
    expect((meta.twitter as { card: string }).card).toBe("summary");
    expect("description" in meta).toBe(false);
  });
});

const news: NewsDetail = {
  slug: "festa",
  title: "Festa",
  excerpt: null,
  publishedAt: "2026-12-01T10:00:00Z",
  activityName: null,
  body: null,
  activitySlug: null,
  seo: { title: null, description: null },
};

const event: EventDetail = {
  slug: "jogo",
  title: "Jogo",
  excerpt: "Resumo do jogo",
  startsAt: "2026-12-20T15:00:00Z",
  allDay: false,
  place: null,
  activityName: null,
  body: null,
  endsAt: null,
  location: null,
  activitySlug: null,
  seo: { title: null, description: null },
};

describe("JSON-LD", () => {
  it("notícia sem fotografia", () => {
    const data = newsJsonLd(news, "https://ccdm.pt/noticias/festa");
    expect(data["@type"]).toBe("NewsArticle");
    expect(data.headline).toBe("Festa");
    expect(data.datePublished).toBe("2026-12-01T10:00:00Z");
    expect("image" in data).toBe(false);
  });

  it("evento: local só quando existe", () => {
    expect(eventJsonLd(event, "https://ccdm.pt/agenda/jogo")).not.toHaveProperty("location");
    const withPlace = eventJsonLd(
      { ...event, location: { name: "Pavilhão", address: "Rua X", mapsUrl: null }, photo },
      "https://ccdm.pt/agenda/jogo",
    );
    expect(withPlace["@type"]).toBe("Event");
    expect(withPlace.startDate).toBe("2026-12-20T15:00:00Z");
    expect(withPlace.location).toMatchObject({ name: "Pavilhão" });
    expect(withPlace.image).toEqual([photo.src]);
  });

  it("organização", () => {
    const data = organizationJsonLd("https://ccdm.pt");
    expect(data["@type"]).toBe("SportsOrganization");
    expect(data.url).toBe("https://ccdm.pt");
  });

  it("o script não pode ser fechado por um título", () => {
    const html = renderToStaticMarkup(
      <JsonLd data={newsJsonLd({ ...news, title: "x</script><b>y" }, "https://ccdm.pt/n")} />,
    );
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(html.endsWith("</script>")).toBe(true);
  });
});
