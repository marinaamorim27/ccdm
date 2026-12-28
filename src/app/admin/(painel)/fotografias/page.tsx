import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { Pagination } from "@/components/admin/content-list";
import { PhotoUploader } from "@/components/admin/photo-uploader";
import { photoLabel } from "@/lib/admin/media/options";
import { listMediaAdmin } from "@/lib/admin/media/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Fotografias", robots: { index: false, follow: false } };

export default function PhotosPage(props: PageProps<"/admin/fotografias">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Fotografias</h1>
      <section aria-labelledby="carregar" className="mt-6 border border-ink/15 bg-white p-4 sm:p-6">
        <h2 id="carregar" className="mb-4 text-lg font-semibold">
          Carregar fotografia
        </h2>
        <p className="mb-4 text-sm text-muted">
          A localização e os outros dados da câmara são apagados. A fotografia só fica visível no
          site quando for usada num conteúdo publicado.
        </p>
        <PhotoUploader refreshAfter />
      </section>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Library searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

function text(value: string | string[] | undefined) {
  return typeof value === "string" ? value.slice(0, 100) : "";
}

async function Library({
  searchParams,
}: {
  searchParams: PageProps<"/admin/fotografias">["searchParams"];
}) {
  await requireStaff("editor");
  const params = await searchParams;
  const q = text(params.q).trim();
  const page = Math.min(Math.max(Number.parseInt(text(params.pagina), 10) || 1, 1), 10_000);
  const { items, totalPages } = await listMediaAdmin(await createClient(), { q, page });

  return (
    <section aria-labelledby="biblioteca" className="mt-10">
      <h2 id="biblioteca" className="text-xl font-semibold">
        Biblioteca
      </h2>
      <SavedNotice value={params.guardado} />
      {params.eliminada === "1" ? (
        <p role="status" className="mt-3 border-l-4 border-ink bg-white px-4 py-3">
          Fotografia eliminada.
        </p>
      ) : null}
      <form method="get" role="search" className="mt-4 flex gap-2">
        <label htmlFor="pesquisa-fotos" className="sr-only">
          Pesquisar pelo texto alternativo
        </label>
        <input
          id="pesquisa-fotos"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Pesquisar pelo texto alternativo"
          className="h-11 min-w-0 flex-1 border border-ink/30 bg-white px-3 text-base"
        />
        <button type="submit" className="h-11 border-2 border-ink px-4 font-medium">
          Pesquisar
        </button>
      </form>
      {items.length === 0 ? (
        <p className="mt-6 text-muted">
          {q ? "Nenhuma fotografia encontrada." : "Ainda não há fotografias."}
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((photo) => (
            <li key={photo.id}>
              <Link
                href={`/admin/fotografias/${photo.id}`}
                className="block border border-ink/15 bg-white"
              >
                {photo.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- miniatura privada por URL assinado de curta duração
                  <img
                    src={photo.thumbUrl}
                    alt={photoLabel(photo.alt)}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <span className="flex aspect-[4/3] items-center justify-center p-2 text-sm">
                    {photoLabel(photo.alt)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} basePath="/admin/fotografias" query={{ q }} />
    </section>
  );
}
