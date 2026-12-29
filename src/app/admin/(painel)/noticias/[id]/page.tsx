import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewsForm } from "@/components/admin/news-form";
import { activityOptions, getNewsAdmin } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notícia", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function EditNewsPage(props: PageProps<"/admin/noticias/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/noticias/[id]">, "params">) {
  const session = await requireStaff("editor");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [news, activities] = await Promise.all([
    getNewsAdmin(supabase, session, id),
    activityOptions(supabase),
  ]);
  if (!news) notFound();

  const publishedLabel = news.publishedAt
    ? `${formatNewsDate(news.publishedAt)}, ${isoToLisbonInput(news.publishedAt).time}`
    : null;

  return (
    <NewsForm
      activities={activities}
      initial={{
        id: news.id,
        values: {
          title: news.title,
          excerpt: news.excerpt,
          body: "",
          cover_media_id: news.cover?.id ?? "",
          activity_id: news.activityId,
          slug: news.slug,
          schedule_date: "",
          schedule_time: "",
        },
        body: news.body,
        cover: news.cover,
        display: news.display,
        publishedLabel,
        canDelete: news.canDelete,
      }}
    />
  );
}
