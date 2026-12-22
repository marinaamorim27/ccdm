import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/admin/status-badge";
import { recentContent, type RecentItem } from "@/lib/admin/dashboard";
import { countNewMessages } from "@/lib/admin/messages/queries";
import { TEAM_MESSAGES } from "@/lib/admin/team/rules";
import { hasMinRole, ROLE_LABEL } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
};

export default function AdminHomePage(props: PageProps<"/admin">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Painel de gestão</h1>
      <Suspense fallback={<p className="mt-6 text-muted">A carregar…</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const session = await requireStaff("editor");
  const [{ erro }, recent, newMessages] = await Promise.all([
    searchParams,
    recentContent(),
    hasMinRole(session.role, "direcao") ? createClient().then(countNewMessages) : 0,
  ]);
  return (
    <>
      {erro === "sem-permissao" ? (
        <p
          role="alert"
          data-form-error
          className="mt-4 border-l-4 border-accent bg-white px-4 py-3"
        >
          A sua função não permite aceder a essa página.
        </p>
      ) : null}
      <p className="mt-2 text-muted">
        Sessão iniciada como {session.email} ({ROLE_LABEL[session.role]}).
      </p>
      {session.fullName ? null : (
        <p className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          <Link href="/admin/conta" className="font-semibold underline underline-offset-4">
            {TEAM_MESSAGES.missingName}
          </Link>
        </p>
      )}
      {newMessages > 0 ? (
        <p className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          <Link
            href="/admin/mensagens?estado=novo"
            className="font-semibold underline underline-offset-4"
          >
            {newMessages === 1 ? "1 mensagem nova" : `${newMessages} mensagens novas`}
          </Link>
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/admin/noticias/nova"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Nova notícia
        </Link>
        <Link
          href="/admin/eventos/novo"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Novo evento
        </Link>
      </div>
      <h2 className="mt-10 text-xl font-semibold">Editado recentemente</h2>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <RecentList title="Notícias" items={recent.news} empty="Ainda não há notícias." />
        <RecentList title="Eventos" items={recent.events} empty="Ainda não há eventos." />
      </div>
    </>
  );
}

function RecentList({
  title,
  items,
  empty,
}: {
  title: string;
  items: RecentItem[];
  empty: string;
}) {
  return (
    <section aria-labelledby={`recentes-${title}`}>
      <h3 id={`recentes-${title}`} className="border-b-2 border-ink pb-1 font-semibold">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-ink/10 bg-white">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-11 items-center justify-between gap-3 px-3 py-2"
              >
                <span className="min-w-0 break-words">{item.title}</span>
                <StatusBadge status={item.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
