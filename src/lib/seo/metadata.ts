import type { Metadata } from "next";
import type { Photo } from "@/lib/data/types";
import { SITE_NAME } from "@/lib/site";

/** Imagem de partilha quando o conteúdo não tem fotografia: o emblema do clube, com fundo branco (o ícone do separador não tem fundo). */
export const DEFAULT_SHARE_IMAGE = "/apple-icon.png";

/**
 * Metadados de uma página pública: título, descrição, endereço canónico e
 * partilha (Open Graph e Twitter). O `metadataBase` do layout torna os
 * caminhos absolutos.
 */
export function pageMetadata(input: {
  title: string;
  description?: string | null;
  path: string;
  image?: Photo;
  type?: "article" | "website";
  publishedAt?: string | null;
}): Metadata {
  const description = input.description?.trim() || undefined;
  const image = input.image
    ? {
        url: input.image.src,
        width: input.image.width,
        height: input.image.height,
        ...(input.image.alt ? { alt: input.image.alt } : {}),
      }
    : { url: DEFAULT_SHARE_IMAGE };
  return {
    title: input.title,
    ...(description ? { description } : {}),
    alternates: { canonical: input.path },
    openGraph: {
      title: input.title,
      ...(description ? { description } : {}),
      url: input.path,
      siteName: SITE_NAME,
      locale: "pt_PT",
      type: input.type ?? "website",
      ...(input.type === "article" && input.publishedAt
        ? { publishedTime: input.publishedAt }
        : {}),
      images: [image],
    },
    twitter: {
      card: input.image ? "summary_large_image" : "summary",
      title: input.title,
      ...(description ? { description } : {}),
      images: [image.url],
    },
  };
}
