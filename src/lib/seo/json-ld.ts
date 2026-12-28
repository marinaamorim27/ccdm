import type { EventDetail, NewsDetail } from "@/lib/data/types";
import { SITE_NAME, SITE_SHORT_NAME } from "@/lib/site";

/*
 * Dados estruturados (schema.org) a partir do que está na base de dados.
 * Só se incluem as propriedades que têm valor: nada é inventado.
 */

type JsonLdObject = Record<string, unknown>;

export function organizationJsonLd(siteUrl: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    name: SITE_NAME,
    alternateName: SITE_SHORT_NAME,
    url: siteUrl,
    logo: new URL("/apple-icon.png", siteUrl).toString(),
  };
}

export function newsJsonLd(news: NewsDetail, url: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: news.title,
    datePublished: news.publishedAt,
    mainEntityOfPage: url,
    ...(news.excerpt ? { description: news.excerpt } : {}),
    ...(news.photo ? { image: [news.photo.src] } : {}),
    publisher: { "@type": "SportsOrganization", name: SITE_NAME },
  };
}

export function eventJsonLd(event: EventDetail, url: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    startDate: event.startsAt,
    url,
    ...(event.endsAt ? { endDate: event.endsAt } : {}),
    ...(event.excerpt ? { description: event.excerpt } : {}),
    ...(event.photo ? { image: [event.photo.src] } : {}),
    ...(event.location
      ? {
          location: {
            "@type": "Place",
            name: event.location.name,
            ...(event.location.address ? { address: event.location.address } : {}),
          },
        }
      : {}),
    organizer: { "@type": "SportsOrganization", name: SITE_NAME },
  };
}
