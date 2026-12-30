import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { EventList } from "@/components/site/event-list";
import { EmptyNote, PageHero, Section, container } from "@/components/site/page-parts";
import { listPastEvents, listUpcomingEvents } from "@/lib/data/public";

export const metadata: Metadata = pageMetadata({
  title: "Agenda",
  description: "Jogos, espetáculos e outros eventos do CCDM.",
  path: "/agenda",
});

export default async function AgendaPage() {
  const [upcoming, past] = await Promise.all([listUpcomingEvents(), listPastEvents()]);
  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      <PageHero title="Agenda" />
      <div className={`${container} space-y-16 py-12 md:py-16`}>
        <Section id="proximos" title="Próximos eventos">
          {upcoming.length === 0 ? (
            <EmptyNote>Sem eventos agendados.</EmptyNote>
          ) : (
            <EventList events={upcoming} />
          )}
        </Section>
        {past.length > 0 ? (
          <Section id="passados" title="Eventos passados">
            <EventList events={past} showYear />
          </Section>
        ) : null}
      </div>
    </main>
  );
}
