import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyNote, PageHero, container } from "@/components/site/page-parts";
import { getGallery, listGalleries } from "@/lib/data/public";
import { slugParams } from "@/lib/data/static-params";
import { formatNewsDate } from "@/lib/format/dates";

export async function generateStaticParams() {
  return slugParams((await listGalleries()).map((gallery) => gallery.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/galeria/[slug]">): Promise<Metadata> {
  const gallery = await getGallery((await params).slug);
  if (!gallery) return {};
  return {
    title: gallery.seo.title ?? gallery.title,
    description: gallery.seo.description ?? gallery.description ?? undefined,
  };
}

export default async function GalleryPage({ params }: PageProps<"/galeria/[slug]">) {
  const gallery = await getGallery((await params).slug);
  if (!gallery) notFound();

  return (
    <main id="conteudo" className="flex-1">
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
            {gallery.items.map((photo) => (
              <li key={photo.src} className="mb-6 break-inside-avoid">
                <figure>
                  <a
                    href={photo.src}
                    className="block"
                    aria-label={`Abrir a fotografia: ${photo.alt}`}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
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
