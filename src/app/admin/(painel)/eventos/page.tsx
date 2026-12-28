import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { ContentList, ListFilters, Pagination } from "@/components/admin/content-list";
import { listEventsAdmin, type EventWhen } from "@/lib/admin/events/queries";
import { pageParam, statusParam, textParam } from "@/lib/admin/list";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Eventos", robots: { index: false, follow: false } };

export default function EventsListPage(props: PageProps<"/admin/eventos">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Eventos</h1>
        <Link
          href="/admin/eventos/novo"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Novo evento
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
  searchParams: PageProps<"/admin/eventos">["searchParams"];
}) {
  await requireStaff("editor");
  const params = await searchParams;
  const q = textParam(params.q);
  const status = statusParam(params.estado);
  const when: EventWhen = textParam(params.quando) === "passados" ? "passados" : "proximos";
  const page = pageParam(params.pagina);
  const { items, totalPages } = await listEventsAdmin(await createClient(), {
    q,
    status,
    when,
    page,
  });
  return (
    <>
      <SavedNotice value={params.guardado} />
      {params.eliminada === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Evento eliminado.
        </p>
      ) : null}
      <div className="mt-6">
        <ListFilters
          q={q}
          status={status}
          extra={
            <div className="flex flex-col gap-1">
              <label htmlFor="quando" className="text-sm font-medium">
                Quando
              </label>
              <select
                id="quando"
                name="quando"
                defaultValue={when}
                className="h-11 border border-ink/30 bg-white px-3 text-base"
              >
                <option value="proximos">Próximos</option>
                <option value="passados">Passados</option>
              </select>
            </div>
          }
        />
      </div>
      <div className="mt-6">
        <ContentList
          items={items}
          basePath="/admin/eventos"
          dateLabel="Data do evento"
          emptyText={
            q || status
              ? "Nenhum evento encontrado."
              : when === "proximos"
                ? "Não há eventos marcados. Comece por criar um."
                : "Não há eventos passados."
          }
        />
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/eventos"
        query={{ q, estado: status, quando: when === "passados" ? "passados" : "" }}
      />
    </>
  );
}
