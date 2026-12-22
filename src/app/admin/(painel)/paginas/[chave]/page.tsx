import { PreviewLink } from "@/components/admin/preview-link";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageForm } from "@/components/admin/page-form";
import {
  isPageKey,
  PAGE_CATALOG,
  pagePublicPath,
  pageStatusLabel,
} from "@/lib/admin/pages/catalog";
import { getPageAdmin } from "@/lib/admin/pages/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Página", robots: { index: false, follow: false } };

export default function EditPagePage(props: PageProps<"/admin/paginas/[chave]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/paginas" className="underline underline-offset-4">
        Voltar às páginas
      </Link>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/paginas/[chave]">, "params">) {
  await requireStaff("direcao");
  const { chave } = await params;
  if (!isPageKey(chave)) notFound();
  const entry = PAGE_CATALOG.find((page) => page.key === chave)!;
  const page = await createClient().then((supabase) => getPageAdmin(supabase, chave));

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold break-words">{entry.name}</h1>
        <span className="inline-block bg-paper-deep px-2 py-0.5 text-sm font-medium">
          {pageStatusLabel(page.display)}
        </span>
      </div>
      <p className="mt-2 text-muted">
        Aparece em: {entry.where}.
        {page.display === "publicado" ? (
          <>
            {" "}
            <a
              href={pagePublicPath(chave)}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Ver no site<span className="sr-only"> (abre num novo separador)</span>
            </a>
          </>
        ) : chave === "apresentacao" ? (
          <>
            {" "}
            Só aparece na página inicial quando não há eventos nem notícias, por isso não tem
            pré-visualização.
          </>
        ) : page.display ? (
          <>
            {" "}
            <PreviewLink kind="pagina" id={chave} />
          </>
        ) : null}
      </p>
      <div className="mt-6">
        <PageForm
          pageKey={chave}
          initial={page.values}
          body={page.body}
          cover={page.cover}
          display={page.display}
          publishedLabel={page.publishedLabel}
        />
      </div>
    </>
  );
}
