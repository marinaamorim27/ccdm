import type { HomeContent } from "@/components/home/types";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { CartazHero } from "./cartaz-hero";
import {
  CartazActivities,
  CartazAgenda,
  CartazContacts,
  CartazMembership,
  CartazNews,
} from "./cartaz-sections";

/** Proposta A: a página inicial como um cartaz de jogo, a vermelho e preto. */
export function HomeCartaz({
  content,
  homeHref,
  headerTone = "night",
}: {
  content: HomeContent;
  homeHref?: string;
  /** "paper": cabeçalho claro, para o emblema aparecer nas cores originais. */
  headerTone?: "night" | "paper";
}) {
  return (
    <div className="font-cartaz-texto">
      <SiteHeader tone={headerTone} homeHref={homeHref} />
      <main id="conteudo">
        <CartazHero featured={content.featured} />
        <CartazActivities activities={content.activities} />
        <CartazAgenda events={content.events} />
        <CartazNews news={content.news} />
        <CartazMembership membership={content.membership} />
        <CartazContacts contacts={content.contacts} />
      </main>
      <SiteFooter tone="night" contacts={content.contacts} />
    </div>
  );
}
