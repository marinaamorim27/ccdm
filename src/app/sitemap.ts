import type { MetadataRoute } from "next";
import { listSitemapEntries } from "@/lib/data/public";
import { siteUrl } from "@/lib/seo/site-url";

/** Páginas fixas do site público (as de conteúdo vêm da base de dados). */
const FIXED_PATHS = [
  "/",
  "/atividades",
  "/agenda",
  "/noticias",
  "/galeria",
  "/sobre",
  "/contactos",
  "/privacidade",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const entries = await listSitemapEntries();
  return [
    ...FIXED_PATHS.map((path) => ({ url: new URL(path, base).toString() })),
    ...entries.map((entry) => ({
      url: new URL(entry.path, base).toString(),
      lastModified: entry.lastModified,
    })),
  ];
}
