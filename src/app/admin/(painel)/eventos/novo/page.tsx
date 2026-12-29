import type { Metadata } from "next";
import { Suspense } from "react";
import { EventForm } from "@/components/admin/event-form";
import { locationOptions } from "@/lib/admin/events/queries";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Novo evento", robots: { index: false, follow: false } };

export default function NewEventPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("editor");
  const supabase = await createClient();
  const [activities, locations] = await Promise.all([
    activityOptions(supabase),
    locationOptions(supabase),
  ]);
  return (
    <EventForm
      activities={activities}
      locations={locations}
      initial={{
        id: null,
        values: {
          title: "",
          excerpt: "",
          body: "",
          cover_media_id: "",
          activity_id: "",
          slug: "",
          start_date: "",
          start_time: "",
          end_date: "",
          end_time: "",
          all_day: "",
          location_id: "",
          location_note: "",
          is_featured: "",
          schedule_date: "",
          schedule_time: "",
        },
        body: { type: "doc", content: [] },
        cover: null,
        display: null,
        publishedLabel: null,
        canDelete: false,
      }}
    />
  );
}
