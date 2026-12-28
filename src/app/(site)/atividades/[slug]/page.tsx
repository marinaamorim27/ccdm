import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo/metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityStatus } from "@/components/site/activity-status";
import { ActivityTabs, type ActivityTab } from "@/components/site/activity-tabs";
import { EventList } from "@/components/site/event-list";
import { NewsList } from "@/components/site/news-list";
import { ResultList } from "@/components/site/result-list";
import { BookList, PeopleList, SimpleList, StandingView } from "@/components/site/section-lists";
import {
  EmptyNote,
  PageHero,
  PhotoCaption,
  RichText,
  container,
} from "@/components/site/page-parts";
import { slugify, uniqueSlug } from "@/lib/admin/slug";
import { getActivity, listActivities } from "@/lib/data/public";
import { slugParams } from "@/lib/data/static-params";
import type { ActivityDetail, ActivitySection } from "@/lib/data/types";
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
      <div className={`${container} py-10 md:py-14`}>
        <ActivityTabs label={`Separadores de ${activity.name}`} tabs={activityTabs(activity)} />
        <p className="mt-14">
          <Link href="/atividades" className="font-semibold underline underline-offset-4">
            Todas as atividades
          </Link>
        </p>
      </div>
    </main>
  );
}

/** A barra dos separadores já tem uma linha: o primeiro da lista não leva outra. */
const UNDER_TABS = "[&>li:first-child]:border-t-0 [&>li:first-child]:pt-0";

/** "Sobre" e os separadores escolhidos no painel que têm alguma coisa para mostrar. */
function activityTabs(activity: ActivityDetail): ActivityTab[] {
  const tabs: ActivityTab[] = [
    { id: "sobre", title: "Sobre", content: <About activity={activity} /> },
  ];
  const taken = new Set(["sobre"]);
  for (const section of activity.sections) {
    const content = sectionContent(section, activity);
    if (!content) continue;
    const id = uniqueSlug(slugify(section.title) || section.kind, taken);
    taken.add(id);
    tabs.push({ id, title: section.title, content });
  }
  return tabs;
}

function sectionContent(
  { kind, items, standing }: ActivitySection,
  activity: ActivityDetail,
): ReactNode {
  switch (kind) {
    case "pessoas":
      return items.length > 0 ? <PeopleList items={items} /> : null;
    case "livros":
      return items.length > 0 ? <BookList items={items} /> : null;
    case "lista":
      return items.length > 0 ? <SimpleList items={items} /> : null;
    case "classificacao":
      return standing ? <StandingView standing={standing} /> : null;
    case "resultados":
      return activity.results.length > 0 ? (
        <div className="max-w-3xl">
          <ResultList results={activity.results} />
        </div>
      ) : null;
    case "agenda":
      return activity.upcomingEvents.length > 0 ? (
        <EventList events={activity.upcomingEvents} showActivity={false} className={UNDER_TABS} />
      ) : null;
    case "noticias":
      return activity.latestNews.length > 0 ? (
        <NewsList news={activity.latestNews} className={UNDER_TABS} />
      ) : null;
    case "equipas":
      return activity.teams.length > 0 || items.length > 0 ? (
        <div className="space-y-8">
          {activity.teams.length > 0 ? <Teams teams={activity.teams} /> : null}
          {items.length > 0 ? <PeopleList items={items} /> : null}
        </div>
      ) : null;
    case "responsaveis":
      return activity.staff.length > 0 ? (
        <PeopleList
          items={activity.staff.map(({ name, role, photo }) => ({
            title: name,
            detail: role,
            date: null,
            rating: null,
            isNext: false,
            photo,
          }))}
        />
      ) : null;
    case "horarios":
      return activity.schedules.length > 0 ? <Schedules schedules={activity.schedules} /> : null;
  }
}

function About({ activity }: { activity: ActivityDetail }) {
  const { location } = activity;
  return (
    <div className="grid gap-12 md:grid-cols-12">
      <div className="md:col-span-7">
        {hasRichText(activity.body) ? (
          <RichText doc={activity.body} />
        ) : (
          <EmptyNote>{PENDING_TEXT}</EmptyNote>
        )}
        <PhotoCaption photo={activity.photo} />
      </div>
      {location ? (
        <div className="md:col-span-5">
          <h3 className="text-muted">Local</h3>
          <p className="text-lg font-semibold">{location.name}</p>
          {location.address ? <p className="text-muted">{location.address}</p> : null}
          {location.mapsUrl ? (
            <a
              href={location.mapsUrl}
              rel="noopener noreferrer"
              target="_blank"
              className="mt-2 inline-block font-semibold underline underline-offset-4"
            >
              Ver no mapa
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Teams({ teams }: { teams: ActivityDetail["teams"] }) {
  return (
    <ul className="max-w-3xl">
      {teams.map((team) => (
        <li key={team.name} className="border-b border-rule py-3">
          <p className="text-lg font-semibold">{team.name}</p>
          <p className="text-muted">
            {[team.ageGroup, team.season, team.competition].filter(Boolean).join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Schedules({ schedules }: { schedules: ActivityDetail["schedules"] }) {
  return (
    <table className="w-full max-w-3xl text-left">
      <thead className="sr-only">
        <tr>
          <th scope="col">Dia</th>
          <th scope="col">Hora</th>
          <th scope="col">Equipa e local</th>
        </tr>
      </thead>
      <tbody>
        {schedules.map((s, index) => (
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
  );
}
