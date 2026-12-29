import type { Metadata } from "next";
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
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("editor");
  const activities = await activityOptions(await createClient());
  return (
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
        canDelete: false,
      }}
    />
  );
}
