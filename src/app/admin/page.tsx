import type { Metadata } from "next";
import { Suspense } from "react";
import { requireSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
};

export default function AdminHomePage() {
  return (
    <main id="conteudo" className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-semibold">Painel de gestão</h1>
      <Suspense fallback={<p className="mt-4 text-muted">A verificar a sessão…</p>}>
        <SessionSummary />
      </Suspense>
    </main>
  );
}

async function SessionSummary() {
  const user = await requireSessionUser();
  return (
    <p className="mt-4 text-muted">
      Sessão iniciada como {user.email ?? "utilizador"}. O painel é construído nas Fases 4 e 5.
    </p>
  );
}
