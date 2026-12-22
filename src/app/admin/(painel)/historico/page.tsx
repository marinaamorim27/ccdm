import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/admin/content-list";
import { isUuid } from "@/lib/admin/fields";
import {
  AUDITED_TABLES,
  describeParts,
  formatChange,
  isAuditedTable,
  TABLE_LABEL,
} from "@/lib/admin/history/labels";
import { historyActors, listHistory } from "@/lib/admin/history/queries";
import { pageParam, textParam } from "@/lib/admin/list";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Histórico", robots: { index: false, follow: false } };

const select = "h-11 max-w-full border border-ink/30 bg-white px-3 text-base";
const DETAIL_ACTIONS = new Set(["update", "publish", "unpublish", "role_change"]);
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default function HistoryPage(props: PageProps<"/admin/historico">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Histórico</h1>
      <p className="mt-2 text-muted">Quem alterou o quê no painel, e quando.</p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <History searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function History({
  searchParams,
}: {
  searchParams: PageProps<"/admin/historico">["searchParams"];
}) {
  await requireStaff("direcao");
  const params = await searchParams;
  const rawActor = textParam(params.pessoa);
  const actor = rawActor === "sistema" || isUuid(rawActor) ? rawActor : "";
  const rawTable = textParam(params.tipo);
  const table = isAuditedTable(rawTable) ? rawTable : "";
  const page = pageParam(params.pagina);
  const supabase = await createClient();
  const [{ items, totalPages }, actors] = await Promise.all([
    listHistory(supabase, { page, actor, table }),
    historyActors(supabase),
  ]);

  return (
    <>
      <form method="get" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="pessoa" className="text-sm font-medium">
            Pessoa
          </label>
          <select id="pessoa" name="pessoa" defaultValue={actor} className={select}>
            <option value="">Todas</option>
            <option value="sistema">Sistema</option>
            {actors.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="tipo" className="text-sm font-medium">
            Tipo de conteúdo
          </label>
          <select id="tipo" name="tipo" defaultValue={table} className={select}>
            <option value="">Todos</option>
            {AUDITED_TABLES.map((key) => (
              <option key={key} value={key}>
                {capitalize(TABLE_LABEL[key].noun)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="h-11 border-2 border-ink px-5 font-medium">
          Filtrar
        </button>
      </form>
      {items.length === 0 ? (
        <p className="mt-8">Não há alterações com estes filtros.</p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {items.map((item) => {
            const { verb, object } = describeParts(item);
            const changes = DETAIL_ACTIONS.has(item.action) ? Object.entries(item.changes) : [];
            return (
              <li key={item.id} className="border-b border-ink/15 py-3">
                <p className="text-sm text-muted">
                  {formatNewsDate(item.createdAt)}, {isoToLisbonInput(item.createdAt).time}
                </p>
                <p className="break-words">
                  <span className="font-semibold">{item.actor}</span>
                  {` ${verb} `}
                  {item.href ? (
                    <Link href={item.href} className="underline underline-offset-4">
                      {object}
                    </Link>
                  ) : (
                    object
                  )}
                </p>
                {changes.length > 0 ? (
                  <details className="mt-1">
                    <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">
                      Ver o que mudou
                    </summary>
                    <div className="mt-1 flex flex-col gap-1 border-l-2 border-ink/15 pl-3 text-sm">
                      {changes.map(([field, change]) => {
                        const { label, text } = formatChange(field, change);
                        return (
                          <p key={field} className="break-words">
                            <span className="font-medium">{label}:</span> {text}
                          </p>
                        );
                      })}
                    </div>
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/historico"
        query={{ pessoa: actor, tipo: table }}
      />
    </>
  );
}
