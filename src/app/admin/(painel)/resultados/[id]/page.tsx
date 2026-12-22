import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { ResultForm } from "@/components/admin/result-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { isUuid } from "@/lib/admin/fields";
import { deleteResult } from "@/lib/admin/results/actions";
import { getResultAdmin, teamOptionGroups } from "@/lib/admin/results/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Resultado", robots: { index: false, follow: false } };

const SAVED: Record<string, string> = {
  save: "Guardado.",
  publish: "Publicado.",
  unpublish: "Retirado do site.",
};

export default function EditResultPage(props: PageProps<"/admin/resultados/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/resultados" className="underline underline-offset-4">
        Voltar aos resultados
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
}: Pick<PageProps<"/admin/resultados/[id]">, "params" | "searchParams">) {
  const session = await requireStaff("editor");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [result, teams] = await Promise.all([
    getResultAdmin(supabase, session, id),
    teamOptionGroups(supabase),
  ]);
  if (!result) notFound();
  const teamName =
    teams.flatMap((group) => group.options).find((option) => option.value === result.values.team_id)
      ?.label ?? "Resultado";
  const title = `${teamName}, ${formatNewsDate(`${result.values.played_on}T12:00:00Z`)}`;
  const savedMessage = typeof query.guardado === "string" ? SAVED[query.guardado] : undefined;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">Resultado</h1>
        <StatusBadge status={result.display} />
      </div>
      <div className="mt-6">
        <ResultForm
          id={result.id}
          status={result.status}
          teams={teams}
          initial={result.values}
          savedMessage={savedMessage}
        />
      </div>
      {result.canDelete ? (
        <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
          <h2 id="eliminar" className="font-semibold">
            Eliminar resultado
          </h2>
          <div className="mt-3">
            <ConfirmDelete title={title} id={result.id} action={deleteResult} />
          </div>
        </section>
      ) : null}
    </>
  );
}
