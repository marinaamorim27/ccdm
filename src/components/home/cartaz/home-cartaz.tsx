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
export function HomeCartaz({ content, homeHref }: { content: HomeContent; homeHref?: string }) {
  return (
    <div className="font-cartaz-texto">
      <SiteHeader tone="night" homeHref={homeHref} />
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
