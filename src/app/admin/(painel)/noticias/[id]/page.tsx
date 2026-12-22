import { PreviewLink } from "@/components/admin/preview-link";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { NewsForm } from "@/components/admin/news-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { SAVED_MESSAGE, parseIntent } from "@/lib/admin/content-form";
import { deleteNews } from "@/lib/admin/news/actions";
import { activityOptions, getNewsAdmin } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notícia", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function EditNewsPage(props: PageProps<"/admin/noticias/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/noticias" className="underline underline-offset-4">
        Voltar às notícias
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
}: Pick<PageProps<"/admin/noticias/[id]">, "params" | "searchParams">) {
  const session = await requireStaff("editor");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [news, activities] = await Promise.all([
    getNewsAdmin(supabase, session, id),
    activityOptions(supabase),
  ]);
  if (!news) notFound();

  let savedMessage: string | undefined;
  if (typeof query.guardado === "string") {
    const fd = new FormData();
    fd.set("intent", query.guardado);
    savedMessage = SAVED_MESSAGE[parseIntent(fd)];
  }
  const publishedLabel = news.publishedAt
    ? `${formatNewsDate(news.publishedAt)}, ${isoToLisbonInput(news.publishedAt).time}`
    : null;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold break-words">Editar notícia</h1>
        <StatusBadge status={news.display} />
      </div>
      <p className="mt-2">
        {news.display === "publicado" ? (
          <a
            href={`/noticias/${news.slug}`}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ver no site<span className="sr-only"> (abre num novo separador)</span>
          </a>
        ) : (
          <PreviewLink kind="noticia" id={news.id} />
        )}
      </p>
      <div className="mt-6">
        <NewsForm
          activities={activities}
          savedMessage={savedMessage}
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
          }}
        />
      </div>
      {news.canDelete ? (
        <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
          <h2 id="eliminar" className="font-semibold">
            Eliminar notícia
          </h2>
          <p className="mt-1 text-sm text-muted">A notícia sai do site e do painel.</p>
          <div className="mt-3">
            <ConfirmDelete title={news.title} id={news.id} action={deleteNews} />
          </div>
        </section>
      ) : null}
    </>
  );
}
