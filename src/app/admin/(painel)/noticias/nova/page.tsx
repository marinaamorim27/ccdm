import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewsForm } from "@/components/admin/news-form";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Nova notícia",
  robots: { index: false, follow: false },
};

export default function NewNewsPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/noticias" className="underline underline-offset-4">
        Voltar às notícias
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Nova notícia</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("editor");
  const activities = await activityOptions(await createClient());
  return (
    <div className="mt-6">
      <NewsForm
        activities={activities}
        initial={{
          id: null,
          values: {
            title: "",
            excerpt: "",
            body: "",
            cover_media_id: "",
            activity_id: "",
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
