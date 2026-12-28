import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyNote, PageHero, container } from "@/components/site/page-parts";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getGalleryPreview, isPreview } from "@/lib/data/preview";
import { getGallery, listGalleries } from "@/lib/data/public";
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
  return slugParams((await listGalleries()).map((gallery) => gallery.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/galeria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  // Na pré-visualização, o separador mostra o título do rascunho.
  const preview = await isPreview();
  const gallery = preview ? await getGalleryPreview(slug) : await getGallery(slug);
  if (!gallery) return {};
  const metadata = pageMetadata({
    title: gallery.seo.title ?? gallery.title,
    description: gallery.seo.description ?? gallery.description,
    path: `/galeria/${gallery.slug}`,
    image: gallery.photo,
  });
  return preview ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function GalleryPage({ params }: PageProps<"/galeria/[slug]">) {
  const { slug } = await params;
  const preview = await isPreview();
  const gallery = preview ? await getGalleryPreview(slug) : await getGallery(slug);
  if (!gallery) notFound();

  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      {preview ? <PreviewBanner path={`/galeria/${gallery.slug}`} /> : null}
      <PageHero
        title={gallery.title}
        size="medium"
        intro={gallery.description}
        kicker={
          gallery.takenOn ? (
            <time dateTime={gallery.takenOn}>{formatNewsDate(gallery.takenOn)}</time>
          ) : undefined
        }
      />
      <div className={`${container} py-12 md:py-16`}>
        {gallery.items.length === 0 ? (
          <EmptyNote>Este álbum ainda não tem fotografias.</EmptyNote>
        ) : (
          <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {gallery.items.map((photo, index) => (
              <li key={photo.src} className="mb-6 break-inside-avoid">
                <figure>
                  <a
                    href={photo.src}
                    className="block"
                    aria-label={
                      photo.alt
                        ? `Abrir a fotografia: ${photo.alt}`
                        : `Abrir a fotografia ${index + 1}`
                    }
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      unoptimized={photo.unoptimized}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="h-auto w-full"
                    />
                  </a>
                  {photo.caption || photo.credit ? (
                    <figcaption className="mt-2 text-sm text-muted">
                      {photo.caption}
                      {photo.caption && photo.credit ? " " : ""}
                      {photo.credit ? `Fotografia: ${photo.credit}` : ""}
                    </figcaption>
                  ) : null}
                </figure>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-12">
          <Link href="/galeria" className="font-semibold underline underline-offset-4">
            Todos os álbuns
          </Link>
        </p>
      </div>
    </main>
  );
}
