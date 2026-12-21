import type { Metadata } from "next";
import { Suspense } from "react";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
};

export default function AdminHomePage(props: PageProps<"/admin">) {
  return (
    <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-semibold">Painel de gestão</h1>
      <Suspense>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const session = await requireStaff("editor");
  const { erro } = await searchParams;
  return (
    <>
      {erro === "sem-permissao" ? (
        <p role="alert" data-form-error className="mt-4 border-l-2 border-accent pl-3 text-sm">
          A sua função não permite aceder a essa página.
        </p>
      ) : null}
      <p className="mt-4 text-muted">
        Sessão iniciada como {session.email} ({ROLE_LABEL[session.role]}). O painel completo é
        construído na Fase 5.
      </p>
    </>
  );
}
