import type { NextConfig } from "next";
import { robotsHeaders } from "./src/lib/seo/robots";
import { buildSecurityHeaders } from "./src/lib/security/headers";

const isDev = process.env.NODE_ENV !== "production";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

function isLocalSupabase(url: string | undefined): boolean {
  if (!url) return false;
  const { hostname } = new URL(url);
  return hostname === "127.0.0.1" || hostname === "localhost";
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // O Supabase local corre em 127.0.0.1: só nesse caso se deixa o otimizador
    // de imagens ir buscar a um IP local. Em produção o URL é público.
    dangerouslyAllowLocalIP: isLocalSupabase(supabaseUrl),
    remotePatterns: supabaseUrl
      ? [new URL(`${new URL(supabaseUrl).origin}/storage/v1/object/public/**`)]
      : [],
  },
  async headers() {
    return [
      { source: "/:path*", headers: buildSecurityHeaders({ supabaseUrl, isDev }) },
      ...robotsHeaders(process.env.NEXT_PUBLIC_SITE_ENV),
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/admin",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async redirects() {
    // URLs do website antigo (GitHub Pages).
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/admin.html", destination: "/admin", permanent: true },
    ];
  },
};

export default nextConfig;
