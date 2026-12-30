import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { ListFilters, Pagination } from "@/components/admin/content-list";
import { StatusBadge } from "@/components/admin/status-badge";
import { listGalleriesAdmin } from "@/lib/admin/galleries/queries";
import { pageParam, statusParam, textParam } from "@/lib/admin/list";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Galerias", robots: { index: false, follow: false } };

export default function GalleriesPage(props: PageProps<"/admin/galerias">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Galerias</h1>
        <Link
          href="/admin/galerias/nova"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Nova galeria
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
  searchParams: PageProps<"/admin/galerias">["searchParams"];
}) {
  await requireStaff("editor");
  const params = await searchParams;
  const q = textParam(params.q);
  const status = statusParam(params.estado);
  const page = pageParam(params.pagina);
  const { items, totalPages } = await listGalleriesAdmin(await createClient(), {
    q,
    status,
    page,
  });
  return (
    <>
      <SavedNotice value={params.guardado} />
      {params.eliminada === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Galeria eliminada. As fotografias continuam na biblioteca.
        </p>
      ) : null}
      <div className="mt-6">
        <ListFilters q={q} status={status} />
      </div>
      {items.length === 0 ? (
        <p className="mt-8">
          {q || status
            ? "Nenhuma galeria encontrada."
            : "Ainda não há galerias. Comece por criar uma."}
        </p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {items.map((item) => (
            <li key={item.id} className="border-b border-ink/15">
              <Link
                href={`/admin/galerias/${item.id}`}
                className="flex min-h-11 items-center gap-4 py-3 hover:bg-white"
              >
                <span className="block size-16 shrink-0 bg-ink/10">
                  {item.coverThumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.coverThumbUrl} alt="" className="size-16 object-cover" />
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-semibold break-words">{item.title}</span>
                  <span className="text-sm text-muted">
                    {[
                      item.takenOn ? formatNewsDate(`${item.takenOn}T12:00:00Z`) : null,
                      item.photoCount === 1 ? "1 fotografia" : `${item.photoCount} fotografias`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <StatusBadge status={item.display} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/galerias"
        query={{ q, estado: status }}
      />
    </>
  );
}
