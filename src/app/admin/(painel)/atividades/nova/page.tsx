import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityForm } from "@/components/admin/activity-form";
import { locationOptions } from "@/lib/admin/events/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Nova atividade",
  robots: { index: false, follow: false },
};

export default function NewActivityPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/atividades" className="underline underline-offset-4">
        Voltar às atividades
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Nova atividade</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("direcao");
  const locations = await locationOptions(await createClient());
  return (
    <div className="mt-6">
      <ActivityForm
        canEdit
        locations={locations}
        initial={{
          id: null,
          values: {
            name: "",
            category: "",
            operating_status: "planeada",
            summary: "",
            body: "",
            location_id: "",
            cover_media_id: "",
            slug: "",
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
