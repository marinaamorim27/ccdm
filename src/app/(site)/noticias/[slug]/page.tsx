import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero, PhotoCredit, RichText, container } from "@/components/site/page-parts";
import { getNews, listNews } from "@/lib/data/public";
import { slugParams } from "@/lib/data/static-params";
import { formatNewsDate } from "@/lib/format/dates";

/**
 * Página com endereço próprio: o conteúdo depende do endereço (params). Sem
 * isto, quando uma etiqueta usada por todas as páginas muda (por exemplo,
 * "contacts" no rodapé), o Next tenta gerar de novo a casca genérica da rota
 * e falha. Ver docs/08-fase-5-parte-4-paginas-contactos-mensagens-historico.md.
 */
export const instant = false;

export async function generateStaticParams() {
  return slugParams((await listNews(1, 50)).items.map((news) => news.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/noticias/[slug]">): Promise<Metadata> {
  const news = await getNews((await params).slug);
  if (!news) return {};
  return {
    title: news.seo.title ?? news.title,
    description: news.seo.description ?? news.excerpt ?? undefined,
  };
}

export default async function NewsPage({ params }: PageProps<"/noticias/[slug]">) {
  const news = await getNews((await params).slug);
  if (!news) notFound();

  return (
    <main id="conteudo" className="flex-1">
      <PageHero
        title={news.title}
        size="medium"
        intro={news.excerpt}
        photo={news.photo}
        kicker={<time dateTime={news.publishedAt}>{formatNewsDate(news.publishedAt)}</time>}
      />
      <article className={`${container} py-12 md:py-16`}>
        <PhotoCredit photo={news.photo} />
        <RichText doc={news.body} />
        <p className="mt-12 flex flex-wrap gap-x-8 gap-y-3">
          {news.activityName && news.activitySlug ? (
            <Link
              href={`/atividades/${news.activitySlug}`}
              className="font-semibold underline underline-offset-4"
            >
              {news.activityName}
            </Link>
          ) : null}
          <Link href="/noticias" className="font-semibold underline underline-offset-4">
            Todas as notícias
          </Link>
        </p>
      </article>
    </main>
  );
}
