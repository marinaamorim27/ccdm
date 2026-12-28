import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/site/json-ld";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getEventPreview, isPreview } from "@/lib/data/preview";
import { eventJsonLd } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/seo/site-url";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventDateText } from "@/components/site/event-date";
import {
  EmptyNote,
  PageHero,
  PhotoCaption,
  RichText,
  Section,
  container,
} from "@/components/site/page-parts";
import { getEvent, listPastEvents, listUpcomingEvents } from "@/lib/data/public";
import { slugParams } from "@/lib/data/static-params";
import { hasRichText } from "@/lib/richtext/render";

/**
 * Página com endereço próprio: o conteúdo depende do endereço (params). Sem
 * isto, quando uma etiqueta usada por todas as páginas muda (por exemplo,
 * "contacts" no rodapé), o Next tenta gerar de novo a casca genérica da rota
 * e falha. Ver docs/08-fase-5-parte-4-paginas-contactos-mensagens-historico.md.
 */
export const instant = false;

export async function generateStaticParams() {
  const [upcoming, past] = await Promise.all([listUpcomingEvents(), listPastEvents()]);
  return slugParams([...upcoming, ...past].map((event) => event.slug));
}

export async function generateMetadata({ params }: PageProps<"/agenda/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  // Na pré-visualização, o separador mostra o título do rascunho.
  const preview = await isPreview();
  const event = preview ? await getEventPreview(slug) : await getEvent(slug);
  if (!event) return {};
  const metadata = pageMetadata({
    title: event.seo.title ?? event.title,
    description: event.seo.description ?? event.excerpt,
    path: `/agenda/${event.slug}`,
    image: event.photo,
  });
  return preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function EventPage({ params }: PageProps<"/agenda/[slug]">) {
  const { slug } = await params;
  const preview = await isPreview();
  const event = preview ? await getEventPreview(slug) : await getEvent(slug);
  if (!event) notFound();

  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      {preview ? <PreviewBanner path={`/agenda/${event.slug}`} /> : null}
      <JsonLd data={eventJsonLd(event, `${siteUrl()}/agenda/${event.slug}`)} />
      <PageHero
        title={event.title}
        size="medium"
        intro={event.excerpt}
        photo={event.photo}
        photoFit="whole"
        kicker={
          <EventDateText
            iso={event.startsAt}
            allDay={event.allDay}
            className="inline-block first-letter:uppercase"
          />
        }
      />
      <div className={`${container} grid gap-12 py-12 md:grid-cols-12 md:py-16`}>
        <div className="md:col-span-7">
          <PhotoCaption photo={event.photo} />
          {hasRichText(event.body) ? (
            <RichText doc={event.body} />
          ) : (
            <EmptyNote>Sem mais informação sobre este evento.</EmptyNote>
          )}
        </div>
        <aside className="space-y-10 md:col-span-5">
          <Section id="quando" title="Quando">
            <p className="text-lg">
              <EventDateText
                iso={event.startsAt}
                allDay={event.allDay}
                className="inline-block first-letter:uppercase"
              />
            </p>
            {event.endsAt ? (
              <p className="text-muted">
                Termina:{" "}
                <EventDateText iso={event.endsAt} allDay={event.allDay} className="inline" />
              </p>
            ) : null}
          </Section>
          {event.place ? (
            <Section id="onde" title="Onde">
              <p className="text-lg font-semibold">{event.place}</p>
              {event.location?.address ? (
                <p className="text-muted">{event.location.address}</p>
              ) : null}
              {event.location?.mapsUrl ? (
                <a
                  href={event.location.mapsUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="mt-2 inline-block font-semibold underline underline-offset-4"
                >
                  Ver no mapa
                </a>
              ) : null}
            </Section>
          ) : null}
          {event.activityName && event.activitySlug ? (
            <Section id="atividade" title="Atividade">
              <Link
                href={`/atividades/${event.activitySlug}`}
                className="text-lg font-semibold underline underline-offset-4"
              >
                {event.activityName}
              </Link>
            </Section>
          ) : null}
        </aside>
        <p className="md:col-span-12">
          <Link href="/agenda" className="font-semibold underline underline-offset-4">
            Toda a agenda
          </Link>
        </p>
      </div>
    </main>
  );
}
