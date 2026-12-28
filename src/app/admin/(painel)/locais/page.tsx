import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { listLocationsAdmin } from "@/lib/admin/locations/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Locais", robots: { index: false, follow: false } };

export default function LocationsPage(props: PageProps<"/admin/locais">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Locais</h1>
        <Link
          href="/admin/locais/novo"
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Novo local
        </Link>
      </div>
      <p className="mt-2 text-muted">
        Sede, campos, pavilhões e outros sítios usados nas atividades, horários e eventos.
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
  searchParams: PageProps<"/admin/locais">["searchParams"];
}) {
  await requireStaff("editor");
  const [params, locations] = await Promise.all([
    searchParams,
    createClient().then(listLocationsAdmin),
  ]);
  return (
    <>
      <SavedNotice value={params.guardado} />
      {params.eliminado === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Local eliminado.
        </p>
      ) : null}
      {locations.length === 0 ? (
        <p className="mt-8">Ainda não há locais. Comece por criar um.</p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {locations.map((location) => (
            <li key={location.id} className="border-b border-ink/15">
              <Link
                href={`/admin/locais/${location.id}`}
                className="flex min-h-11 flex-col justify-center py-3 hover:bg-white"
              >
                <span className="font-semibold break-words">{location.name}</span>
                {location.address ? (
                  <span className="text-sm text-muted break-words">{location.address}</span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
