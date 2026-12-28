import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { Pagination } from "@/components/admin/content-list";
import { StatusBadge } from "@/components/admin/status-badge";
import { isUuid } from "@/lib/admin/fields";
import { pageParam, textParam } from "@/lib/admin/list";
import { listResultsAdmin, resultActivityOptions } from "@/lib/admin/results/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Resultados", robots: { index: false, follow: false } };

export default function ResultsPage(props: PageProps<"/admin/resultados">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Resultados</h1>
        <Link
          href="/admin/resultados/novo"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Novo resultado
        </Link>
      </div>
      <p className="mt-2 text-muted">
        Os 5 resultados publicados mais recentes aparecem na página de cada atividade.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/resultados">["searchParams"];
}) {
  await requireStaff("editor");
  const params = await searchParams;
  const activity = textParam(params.atividade);
  const activityId = isUuid(activity) ? activity : null;
  const page = pageParam(params.pagina);
  const supabase = await createClient();
  const [{ items, totalPages }, activities] = await Promise.all([
    listResultsAdmin(supabase, { activityId, page }),
    resultActivityOptions(supabase),
  ]);
  return (
    <>
      <SavedNotice value={params.guardado} />
      {params.eliminado === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Resultado eliminado.
        </p>
      ) : null}
      <form className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor="atividade" className="text-sm font-medium">
            Atividade
          </label>
          <select
            id="atividade"
            name="atividade"
            defaultValue={activityId ?? ""}
            className="h-11 border border-ink/30 bg-white px-3 text-base"
          >
            <option value="">Todas</option>
            {activities.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="h-11 border-2 border-ink px-5 font-medium">
          Filtrar
        </button>
      </form>
      {items.length === 0 ? (
        <p className="mt-8">
          {activityId ? "Esta atividade ainda não tem resultados." : "Ainda não há resultados."}
        </p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {items.map((item) => (
            <li key={item.id} className="border-b border-ink/15">
              <Link
                href={`/admin/resultados/${item.id}`}
                className="flex min-h-11 flex-wrap items-center justify-between gap-3 py-3 hover:bg-white"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold break-words">
                    {item.teamName}
                    <span className="font-normal text-muted"> · {item.activityName}</span>
                  </span>
                  <span className="text-sm text-muted">
                    {formatNewsDate(`${item.playedOn}T12:00:00Z`)}
                    {item.description ? ` · ${item.description}` : null}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{item.score}</span>
                  <StatusBadge status={item.display} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/resultados"
        query={{ atividade: activityId ?? "" }}
      />
    </>
  );
}
