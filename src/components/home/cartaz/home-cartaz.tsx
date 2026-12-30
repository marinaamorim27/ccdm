import type { HomeContent } from "@/lib/data/types";
import { CartazHero } from "./cartaz-hero";
import {
  CartazActivities,
  CartazAgenda,
  CartazContacts,
  CartazMembership,
  CartazNews,
} from "./cartaz-sections";

/** Página inicial em forma de cartaz, a vermelho e preto. */
export function HomeCartaz({ content }: { content: HomeContent }) {
  return (
    <main id="conteudo" tabIndex={-1}>
      <CartazHero featured={content.featured} />
      <CartazActivities activities={content.activities} />
      <CartazAgenda events={content.events} />
      <CartazNews news={content.news} />
      <CartazMembership />
      <CartazContacts contacts={content.contacts} />
    </main>
  );
}
