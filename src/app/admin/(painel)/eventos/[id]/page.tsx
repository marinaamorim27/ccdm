import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventForm } from "@/components/admin/event-form";
import { getEventAdmin, locationOptions } from "@/lib/admin/events/queries";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Evento", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function EditEventPage(props: PageProps<"/admin/eventos/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/eventos/[id]">, "params">) {
  const session = await requireStaff("editor");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [event, activities, locations] = await Promise.all([
    getEventAdmin(supabase, session, id),
    activityOptions(supabase),
    locationOptions(supabase),
  ]);
  if (!event) notFound();

  const publishedLabel = event.publishedAt
    ? `${formatNewsDate(event.publishedAt)}, ${isoToLisbonInput(event.publishedAt).time}`
    : null;

  return (
    <EventForm
      activities={activities}
      locations={locations}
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
          is_featured: event.isFeatured ? "on" : "",
          schedule_date: "",
          schedule_time: "",
        },
        body: event.body,
        cover: event.cover,
        display: event.display,
        publishedLabel,
        canDelete: event.canDelete,
      }}
    />
  );
}
