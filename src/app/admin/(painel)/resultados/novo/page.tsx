import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResultForm } from "@/components/admin/result-form";
import { teamOptionGroups } from "@/lib/admin/results/queries";
import { requireStaff } from "@/lib/auth/session";
import { lisbonDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Novo resultado",
  robots: { index: false, follow: false },
};

export default function NewResultPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("editor");
  const teams = await teamOptionGroups(await createClient());
  if (teams.length === 0)
    return (
      <div className="px-4 py-8 lg:px-8">
        <Link href="/admin/resultados" className="underline underline-offset-4">
          Voltar aos resultados
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Novo resultado</h1>
        <p className="mt-6">
          Ainda não há equipas. A Direção acrescenta-as na página de cada atividade.
        </p>
      </div>
    );
  return (
    <ResultForm
      id={null}
      display={null}
      heading="Novo resultado"
      teams={teams}
      initial={{
        team_id: "",
        played_on: lisbonDate(new Date()),
        kind: "jogo",
        opponent: "",
        venue: "",
        score_for: "",
        score_against: "",
        result_text: "",
        competition: "",
        notes: "",
      }}
    />
  );
}
