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
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/auth", "/api"] },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}

/**
 * Fora de produção (pré-visualização da Vercel, desenvolvimento), todas as
 * respostas pedem para não serem indexadas. O robots.txt sozinho não chega:
 * um endereço bloqueado pode aparecer nos resultados se alguém o partilhar.
 */
export function robotsHeaders(siteEnv: string | undefined) {
  if (siteEnv === "production") return [];
  return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
}
