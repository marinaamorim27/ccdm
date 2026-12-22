import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/admin/content-list";
import { pageParam, textParam } from "@/lib/admin/list";
import { listMessages } from "@/lib/admin/messages/queries";
import {
  inboxStatusParam,
  messageExcerpt,
  MESSAGE_STATUSES,
  MESSAGE_STATUS_LABEL,
  RETENTION_NOTE,
} from "@/lib/admin/messages/rules";
import { requireStaff } from "@/lib/auth/session";
import { SUBJECTS, type Subject } from "@/lib/contact/schema";
import { formatNewsDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mensagens", robots: { index: false, follow: false } };

const FILTER_LABEL: Record<string, string> = {
  novo: "Novas",
  lido: "Lidas",
  respondido: "Respondidas",
  arquivado: "Arquivadas",
};

const select = "h-11 border border-ink/30 bg-white px-3 text-base";

function subjectParam(value: unknown): Subject | "" {
  return typeof value === "string" && value in SUBJECTS ? (value as Subject) : "";
}

export default function MessagesPage(props: PageProps<"/admin/mensagens">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Mensagens</h1>
      <p className="mt-2 text-muted">
        As mensagens enviadas pelo formulário da página «Contactos». {RETENTION_NOTE}
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Inbox searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Inbox({
  searchParams,
}: {
  searchParams: PageProps<"/admin/mensagens">["searchParams"];
}) {
  await requireStaff("direcao");
  const params = await searchParams;
  const status = inboxStatusParam(textParam(params.estado));
  const subject = subjectParam(textParam(params.assunto));
  const page = pageParam(params.pagina);
  const { items, totalPages } = await createClient().then((supabase) =>
    listMessages(supabase, { status, subject, page }),
  );

  return (
    <>
      {params.eliminada === "1" || params.nova === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          {params.nova === "1" ? "Mensagem marcada como nova." : "Mensagem eliminada."}
        </p>
      ) : null}
      <form method="get" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <label htmlFor="estado" className="text-sm font-medium">
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={status} className={select}>
            <option value="">Todas exceto arquivadas</option>
            {MESSAGE_STATUSES.map((key) => (
              <option key={key} value={key}>
                {FILTER_LABEL[key]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="assunto" className="text-sm font-medium">
            Assunto
          </label>
          <select id="assunto" name="assunto" defaultValue={subject} className={select}>
            <option value="">Todos</option>
            {(Object.keys(SUBJECTS) as Subject[]).map((key) => (
              <option key={key} value={key}>
                {SUBJECTS[key]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="h-11 border-2 border-ink px-5 font-medium">
          Filtrar
        </button>
      </form>
      {items.length === 0 ? (
        <p className="mt-8">Não há mensagens com estes filtros.</p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {items.map((item) => {
            const isNew = item.status === "novo";
            return (
              <li key={item.id} className="border-b border-ink/15 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <Link
                    href={`/admin/mensagens/${item.id}`}
                    className={`break-words underline underline-offset-4 ${isNew ? "font-bold" : ""}`}
                  >
                    {item.name}
                  </Link>
                  <span className={`text-sm ${isNew ? "font-bold" : "text-muted"}`}>
                    {MESSAGE_STATUS_LABEL[item.status]}
                  </span>
                </div>
                <p className="text-sm text-muted">
                  {SUBJECTS[item.subject]}, {formatNewsDate(item.createdAt)}
                </p>
                <p className={`truncate ${isNew ? "font-semibold" : ""}`}>
                  {messageExcerpt(item.message)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/mensagens"
        query={{ estado: status, assunto: subject }}
      />
    </>
  );
}
