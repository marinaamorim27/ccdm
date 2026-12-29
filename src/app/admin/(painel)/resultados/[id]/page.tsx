import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultForm } from "@/components/admin/result-form";
import { isUuid } from "@/lib/admin/fields";
import { getResultAdmin, teamOptionGroups } from "@/lib/admin/results/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Resultado", robots: { index: false, follow: false } };

export default function EditResultPage(props: PageProps<"/admin/resultados/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/resultados/[id]">, "params">) {
  const session = await requireStaff("editor");
  const { id } = await params;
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

  return (
    <ResultForm
      id={result.id}
      display={result.display}
      heading={title}
      canDelete={result.canDelete}
      teams={teams}
      initial={result.values}
    />
  );
}
