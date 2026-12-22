import { describe, expect, it } from "vitest";
import { buildRobots } from "@/lib/seo/robots";

describe("buildRobots", () => {
  it("bloqueia a indexação fora de produção", () => {
    expect(buildRobots("preview", "https://ccdm.pt")).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
    expect(buildRobots(undefined, "https://ccdm.pt").rules).toEqual({
      userAgent: "*",
      disallow: "/",
    });
  });

  it("em produção permite o site e esconde a administração", () => {
    const robots = buildRobots("production", "https://ccdm.pt");
    expect(robots.rules).toMatchObject({
      allow: "/",
      disallow: ["/admin", "/auth", "/api", "/propostas"],
    });
    expect(robots.sitemap).toBe("https://ccdm.pt/sitemap.xml");
  });
});
