import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { pageStatusLabel } from "@/lib/admin/pages/catalog";
import { listPagesAdmin } from "@/lib/admin/pages/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Páginas", robots: { index: false, follow: false } };

export default function PagesPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Páginas</h1>
      <p className="mt-2 text-muted">
        Os textos fixos do site: história, missão, instalações, privacidade e apresentação.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <List />
      </Suspense>
    </main>
  );
}

async function List() {
  await requireStaff("direcao");
  const pages = await createClient().then(listPagesAdmin);
  return (
    <table className="mt-6 w-full border-t border-ink/15 text-left">
      <thead className="sr-only">
        <tr>
          <th scope="col">Página</th>
          <th scope="col">Estado</th>
        </tr>
      </thead>
      <tbody>
        {pages.map((page) => (
          <tr key={page.key} className="border-b border-ink/15 align-top">
            <td className="py-3 pr-3">
              <Link
                href={`/admin/paginas/${page.key}`}
                className="font-semibold underline underline-offset-4"
              >
                {page.name}
              </Link>
              <span className="block text-sm text-muted">{page.where}</span>
            </td>
            <td className={`py-3 text-right ${page.display ? "" : "text-muted"}`}>
              {pageStatusLabel(page.display)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
