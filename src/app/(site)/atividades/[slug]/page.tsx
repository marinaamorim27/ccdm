import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityStatus } from "@/components/site/activity-status";
import { EventList } from "@/components/site/event-list";
import { NewsList } from "@/components/site/news-list";
import { ResultList } from "@/components/site/result-list";
import {
  EmptyNote,
  PageHero,
  PhotoCredit,
  RichText,
  Section,
  container,
} from "@/components/site/page-parts";
import { getActivity, listActivities } from "@/lib/data/public";
import { slugParams } from "@/lib/data/static-params";
import { hasRichText } from "@/lib/richtext/render";
import { CATEGORY_LABEL, PENDING_TEXT } from "@/lib/site";

/**
 * Página com endereço próprio: o conteúdo depende do endereço (params). Sem
 * isto, quando uma etiqueta usada por todas as páginas muda (por exemplo,
 * "contacts" no rodapé), o Next tenta gerar de novo a casca genérica da rota
 * e falha. Ver docs/08-fase-5-parte-4-paginas-contactos-mensagens-historico.md.
 */
export const instant = false;

export async function generateStaticParams() {
  return slugParams((await listActivities()).map((activity) => activity.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/atividades/[slug]">): Promise<Metadata> {
  const activity = await getActivity((await params).slug);
  if (!activity) return {};
  return pageMetadata({
    title: activity.seo.title ?? activity.name,
    description: activity.seo.description ?? activity.summary,
    path: `/atividades/${activity.slug}`,
    image: activity.photo,
  });
}

export default async function ActivityPage({ params }: PageProps<"/atividades/[slug]">) {
  const activity = await getActivity((await params).slug);
  if (!activity) notFound();

  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      <PageHero
        title={activity.name}
        intro={activity.summary}
        photo={activity.photo}
        kicker={
          <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>{CATEGORY_LABEL[activity.category]}</span>
            <ActivityStatus status={activity.operatingStatus} tone="night" />
          </span>
        }
      />
      <div className={`${container} grid gap-12 py-12 md:grid-cols-12 md:py-16`}>
        <div className="space-y-12 md:col-span-7">
          <PhotoCredit photo={activity.photo} />
          {hasRichText(activity.body) ? (
            <RichText doc={activity.body} />
          ) : (
            <EmptyNote>{PENDING_TEXT}</EmptyNote>
          )}
          <Section id="horarios" title="Horários">
            {activity.schedules.length === 0 ? (
              <EmptyNote>Sem horários publicados.</EmptyNote>
            ) : (
              <table className="w-full text-left">
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Dia</th>
                    <th scope="col">Hora</th>
                    <th scope="col">Equipa e local</th>
                  </tr>
                </thead>
                <tbody>
                  {activity.schedules.map((s, index) => (
                    <tr key={index} className="border-b border-rule align-top">
                      <th scope="row" className="py-3 pr-4 font-semibold">
                        {s.weekday}
                      </th>
                      <td className="py-3 pr-4 whitespace-nowrap tabular-nums">
                        {s.start}–{s.end}
                      </td>
                      <td className="py-3 text-muted">
                        {[s.team, s.place].filter(Boolean).join(", ")}
                        {s.notes ? <span className="block">{s.notes}</span> : null}
                        {s.from ? (
                          <span className="block font-medium text-ink">A partir de {s.from}</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
        <aside className="space-y-12 md:col-span-5">
          {activity.teams.length > 0 ? (
            <Section id="equipas" title="Equipas">
              <ul className="space-y-4">
                {activity.teams.map((team) => (
                  <li key={team.name}>
                    <p className="text-lg font-semibold">{team.name}</p>
                    <p className="text-muted">
                      {[team.ageGroup, team.season, team.competition].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          {activity.results.length > 0 ? (
            <Section id="resultados" title="Últimos resultados">
              <ResultList results={activity.results} />
            </Section>
          ) : null}
          {activity.staff.length > 0 ? (
            <Section id="responsaveis" title="Responsáveis">
              <ul className="space-y-3">
                {activity.staff.map((person) => (
                  <li key={`${person.name}:${person.role}`}>
                    <p className="text-lg font-semibold">{person.name}</p>
                    <p className="text-muted">{person.role}</p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          {activity.location ? (
            <Section id="local" title="Local">
              <p className="text-lg font-semibold">{activity.location.name}</p>
              {activity.location.address ? (
                <p className="text-muted">{activity.location.address}</p>
              ) : null}
              {activity.location.mapsUrl ? (
                <a
                  href={activity.location.mapsUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="mt-2 inline-block font-semibold underline underline-offset-4"
                >
                  Ver no mapa
                </a>
              ) : null}
            </Section>
          ) : null}
        </aside>
        {activity.upcomingEvents.length > 0 ? (
          <Section id="eventos" title="Próximos eventos" className="md:col-span-12">
            <EventList events={activity.upcomingEvents} />
          </Section>
        ) : null}
        {activity.latestNews.length > 0 ? (
          <Section id="noticias" title="Notícias" className="md:col-span-12">
            <NewsList news={activity.latestNews} />
          </Section>
        ) : null}
        <p className="md:col-span-12">
          <Link href="/atividades" className="font-semibold underline underline-offset-4">
            Todas as atividades
          </Link>
        </p>
      </div>
    </main>
  );
}
