import type { MetadataRoute } from "next";
import { buildRobots } from "@/lib/seo/robots";

export default function robots(): MetadataRoute.Robots {
  return buildRobots(
    process.env.NEXT_PUBLIC_SITE_ENV,
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  );
}
