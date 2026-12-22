import type { Metadata } from "next";
import { HomeCartaz } from "@/components/home/cartaz/home-cartaz";
import { JsonLd } from "@/components/site/json-ld";
import { getHomeContent } from "@/lib/data/public";
import { organizationJsonLd } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/seo/site-url";

/** O título e a partilha vêm do layout; aqui só o endereço canónico. */
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd(siteUrl())} />
      <HomeCartaz content={await getHomeContent()} />
    </>
  );
}
