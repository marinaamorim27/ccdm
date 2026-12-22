import type { HomeContent } from "@/components/home/types";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import {
  JornalActivities,
  JornalAgenda,
  JornalContacts,
  JornalHero,
  JornalMembership,
  JornalNews,
} from "./jornal-sections";

/** Proposta B: a página inicial como a primeira página de um jornal local. */
export function HomeJornal({ content, homeHref }: { content: HomeContent; homeHref?: string }) {
  return (
    <div className="bg-paper font-jornal-texto text-ink">
      <SiteHeader tone="paper" homeHref={homeHref} />
      <main id="conteudo">
        <JornalHero featured={content.featured} />
        <JornalActivities activities={content.activities} />
        <JornalAgenda events={content.events} />
        <JornalNews news={content.news} />
        <JornalMembership membership={content.membership} />
        <JornalContacts contacts={content.contacts} />
      </main>
      <SiteFooter tone="paper" contacts={content.contacts} />
    </div>
  );
}
