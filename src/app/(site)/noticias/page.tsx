import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import Link from "next/link";
import { Suspense } from "react";
import { NewsList } from "@/components/site/news-list";
import { EmptyNote, PageHero, container } from "@/components/site/page-parts";
import { listNews, NEWS_PER_PAGE } from "@/lib/data/public";

export const metadata: Metadata = pageMetadata({
  title: "Notícias",
  description: "Notícias do Centro Cultural e Desportivo de Macieira.",
  path: "/noticias",
});

/** Número da página a partir de ?pagina=N; qualquer valor inválido é a página 1. */
function pageNumber(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
}

async function NewsPageList({
  searchParams,
}: {
  searchParams: PageProps<"/noticias">["searchParams"];
}) {
  const page = pageNumber((await searchParams).pagina);
  const { items, total } = await listNews(page);
  const lastPage = Math.max(1, Math.ceil(total / NEWS_PER_PAGE));
  if (items.length === 0) return <EmptyNote>Sem notícias publicadas.</EmptyNote>;
  return (
    <>
      <NewsList news={items} headingLevel={2} />
      {lastPage > 1 ? (
        <nav aria-label="Páginas de notícias" className="mt-10 flex justify-between gap-6">
          {page > 1 ? (
            <Link
              href={page === 2 ? "/noticias" : `/noticias?pagina=${page - 1}`}
              className="font-semibold underline underline-offset-4"
            >
              Notícias mais recentes
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Página {page} de {lastPage}
          </span>
          {page < lastPage ? (
            <Link
              href={`/noticias?pagina=${page + 1}`}
              className="font-semibold underline underline-offset-4"
            >
              Notícias anteriores
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  );
}

export default function NewsIndexPage({ searchParams }: PageProps<"/noticias">) {
  // min-h-svh: a lista chega em streaming; o rodapé começa abaixo do ecrã e não salta
  // quando o conteúdo aparece (estabilidade do layout no telemóvel).
  return (
    <main id="conteudo" tabIndex={-1} className="min-h-svh flex-1">
      <PageHero title="Notícias" />
      <div className={`${container} py-12 md:py-16`}>
        <Suspense fallback={<p className="text-lg text-muted">A carregar notícias…</p>}>
          <NewsPageList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
