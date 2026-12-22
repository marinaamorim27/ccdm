import { PreviewLink } from "@/components/admin/preview-link";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { EventForm } from "@/components/admin/event-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { SAVED_MESSAGE, parseIntent } from "@/lib/admin/content-form";
import { deleteEvent } from "@/lib/admin/events/actions";
import { getEventAdmin, locationOptions } from "@/lib/admin/events/queries";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Evento", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function EditEventPage(props: PageProps<"/admin/eventos/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/eventos" className="underline underline-offset-4">
        Voltar aos eventos
      </Link>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Editor params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Editor({
  params,
  searchParams,
}: Pick<PageProps<"/admin/eventos/[id]">, "params" | "searchParams">) {
  const session = await requireStaff("editor");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [event, activities, locations] = await Promise.all([
    getEventAdmin(supabase, session, id),
    activityOptions(supabase),
    locationOptions(supabase),
  ]);
  if (!event) notFound();

  let savedMessage: string | undefined;
  if (typeof query.guardado === "string") {
    const fd = new FormData();
    fd.set("intent", query.guardado);
    savedMessage = SAVED_MESSAGE[parseIntent(fd)];
  }
  const publishedLabel = event.publishedAt
    ? `${formatNewsDate(event.publishedAt)}, ${isoToLisbonInput(event.publishedAt).time}`
    : null;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold break-words">Editar evento</h1>
        <StatusBadge status={event.display} />
      </div>
      <p className="mt-2">
        {event.display === "publicado" ? (
          <a
            href={`/agenda/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ver no site<span className="sr-only"> (abre num novo separador)</span>
          </a>
        ) : (
          <PreviewLink kind="evento" id={event.id} />
        )}
      </p>
      <div className="mt-6">
        <EventForm
          activities={activities}
          locations={locations}
          savedMessage={savedMessage}
          initial={{
            id: event.id,
            values: {
              title: event.title,
              excerpt: event.excerpt,
              body: "",
              cover_media_id: event.cover?.id ?? "",
              activity_id: event.activityId,
              slug: event.slug,
              start_date: event.start.date,
              start_time: event.start.time,
              end_date: event.end?.date ?? "",
              end_time: event.end?.time ?? "",
              all_day: event.allDay ? "on" : "",
              location_id: event.locationId,
              location_note: event.locationNote,
              schedule_date: "",
              schedule_time: "",
            },
            body: event.body,
            cover: event.cover,
            display: event.display,
            publishedLabel,
          }}
        />
      </div>
      {event.canDelete ? (
        <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
          <h2 id="eliminar" className="font-semibold">
            Eliminar evento
          </h2>
          <p className="mt-1 text-sm text-muted">O evento sai do site e do painel.</p>
          <div className="mt-3">
            <ConfirmDelete title={event.title} id={event.id} action={deleteEvent} />
          </div>
        </section>
      ) : null}
    </>
  );
}
