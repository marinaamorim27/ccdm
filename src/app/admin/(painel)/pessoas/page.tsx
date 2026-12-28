import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Portrait } from "@/components/admin/portrait";
import { SavedNotice } from "@/components/admin/saved-notice";
import { textParam } from "@/lib/admin/list";
import { listPeopleAdmin } from "@/lib/admin/people/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pessoas", robots: { index: false, follow: false } };

export default function PeoplePage(props: PageProps<"/admin/pessoas">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Pessoas</h1>
        <Link
          href="/admin/pessoas/nova"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Nova pessoa
        </Link>
      </div>
      <p className="mt-2 text-muted">
        Membros da direção e responsáveis das atividades. Cada pessoa é registada uma vez.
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
  searchParams: PageProps<"/admin/pessoas">["searchParams"];
}) {
  await requireStaff("direcao");
  const params = await searchParams;
  const q = textParam(params.q);
  const people = await listPeopleAdmin(await createClient(), q);
  return (
    <>
      <SavedNotice value={params.guardado} />
      {params.eliminada === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Pessoa eliminada.
        </p>
      ) : null}
      <form role="search" className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor="q" className="text-sm font-medium">
            Procurar pelo nome
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            className="h-11 border border-ink/30 bg-white px-3 text-base"
          />
        </div>
        <button type="submit" className="h-11 border-2 border-ink px-5 font-medium">
          Procurar
        </button>
      </form>
      {people.length === 0 ? (
        <p className="mt-8">
          {q ? "Nenhuma pessoa encontrada." : "Ainda não há pessoas. Comece por criar uma."}
        </p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {people.map((person) => (
            <li key={person.id} className="border-b border-ink/15">
              <Link
                href={`/admin/pessoas/${person.id}`}
                className="flex min-h-11 items-center gap-3 py-3 hover:bg-white"
              >
                <Portrait photo={person.photo} />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold break-words">{person.name}</span>
                    <span
                      className={`border px-2 text-xs font-medium ${
                        person.isPublic ? "border-ink" : "border-accent-ink text-accent-ink"
                      }`}
                    >
                      {person.isPublic ? "Aparece no site" : "Não aparece no site"}
                    </span>
                  </span>
                  {person.roles.length ? (
                    <span className="text-sm text-muted break-words">
                      {person.roles.join(" · ")}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
