import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EventForm } from "@/components/admin/event-form";
import { locationOptions } from "@/lib/admin/events/queries";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Novo evento", robots: { index: false, follow: false } };

export default function NewEventPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/eventos" className="underline underline-offset-4">
        Voltar aos eventos
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Novo evento</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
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
    <div className="mt-6">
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
        }}
      />
    </div>
  );
}
