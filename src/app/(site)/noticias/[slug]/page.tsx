import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero, PhotoCaption, RichText, container } from "@/components/site/page-parts";
import { getNews, listNews } from "@/lib/data/public";
import { slugParams } from "@/lib/data/static-params";
import { formatNewsDate } from "@/lib/format/dates";
import { JsonLd } from "@/components/site/json-ld";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getNewsPreview, isPreview } from "@/lib/data/preview";
import { newsJsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteUrl } from "@/lib/seo/site-url";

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
  const { slug } = await params;
  // Na pré-visualização, o separador mostra o título do rascunho.
  const preview = await isPreview();
  const news = preview ? await getNewsPreview(slug) : await getNews(slug);
  if (!news) return {};
  const metadata = pageMetadata({
    title: news.seo.title ?? news.title,
    description: news.seo.description ?? news.excerpt,
    path: `/noticias/${news.slug}`,
    image: news.photo,
    type: "article",
    publishedAt: news.publishedAt,
  });
  return preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function NewsPage({ params }: PageProps<"/noticias/[slug]">) {
  const { slug } = await params;
  const preview = await isPreview();
  const news = preview ? await getNewsPreview(slug) : await getNews(slug);
  if (!news) notFound();

  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      {preview ? <PreviewBanner path={`/noticias/${news.slug}`} /> : null}
      <JsonLd data={newsJsonLd(news, `${siteUrl()}/noticias/${news.slug}`)} />
      <PageHero
        title={news.title}
        size="medium"
        intro={news.excerpt}
        photo={news.photo}
        photoFit="whole"
        kicker={<time dateTime={news.publishedAt}>{formatNewsDate(news.publishedAt)}</time>}
      />
      <article className={`${container} py-12 md:py-16`}>
        <PhotoCaption photo={news.photo} />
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
