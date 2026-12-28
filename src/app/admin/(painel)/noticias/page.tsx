import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { ContentList, ListFilters, Pagination } from "@/components/admin/content-list";
import { pageParam, statusParam, textParam } from "@/lib/admin/list";
import { listNewsAdmin } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notícias", robots: { index: false, follow: false } };

export default function NewsListPage(props: PageProps<"/admin/noticias">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Notícias</h1>
        <Link
          href="/admin/noticias/nova"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Nova notícia
        </Link>
      </div>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/noticias">["searchParams"];
}) {
  await requireStaff("editor");
  const params = await searchParams;
  const q = textParam(params.q);
  const status = statusParam(params.estado);
  const page = pageParam(params.pagina);
  const { items, totalPages } = await listNewsAdmin(await createClient(), { q, status, page });
  return (
    <>
      <SavedNotice value={params.guardado} />
      {params.eliminada === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Notícia eliminada.
        </p>
      ) : null}
      <div className="mt-6">
        <ListFilters q={q} status={status} />
      </div>
      <div className="mt-6">
        <ContentList
          items={items}
          basePath="/admin/noticias"
          dateLabel="Publicação"
          emptyText={
            q || status
              ? "Nenhuma notícia encontrada."
              : "Ainda não há notícias. Comece por criar uma."
          }
        />
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/noticias"
        query={{ q, estado: status }}
      />
    </>
  );
}
