import type { MetadataRoute } from "next";

/**
 * Só o site de produção pode ser indexado. As pré-visualizações e o
 * desenvolvimento bloqueiam todos os motores de busca.
 */
export function buildRobots(siteEnv: string | undefined, siteUrl: string): MetadataRoute.Robots {
  if (siteEnv !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/auth", "/api", "/propostas"] },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
