import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import Image from "next/image";
import Link from "next/link";
import { EmptyNote, PageHero, container } from "@/components/site/page-parts";
import { listGalleries } from "@/lib/data/public";
import { formatNewsDate } from "@/lib/format/dates";

export const metadata: Metadata = pageMetadata({
  title: "Galeria",
  description: "Fotografias das atividades e eventos do CCDM.",
  path: "/galeria",
});

export default async function GalleriesPage() {
  const galleries = await listGalleries();
  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      <PageHero title="Galeria" />
      <div className={`${container} py-12 md:py-16`}>
        {galleries.length === 0 ? (
          <EmptyNote>Sem fotografias publicadas.</EmptyNote>
        ) : (
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {galleries.map((gallery) => (
              <li key={gallery.slug} className="border-t-4 border-ink pt-4">
                <Link href={`/galeria/${gallery.slug}`} className="group block">
                  {gallery.photo ? (
                    <div className="relative mb-4 aspect-[4/3] bg-paper-deep">
                      <Image
                        src={gallery.photo.src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <h2 className="font-cartaz text-3xl leading-tight font-bold uppercase group-hover:text-accent-ink">
                    {gallery.title}
                  </h2>
                </Link>
                {gallery.takenOn ? (
                  <p className="mt-1 text-muted">
                    <time dateTime={gallery.takenOn}>{formatNewsDate(gallery.takenOn)}</time>
                  </p>
                ) : null}
                {gallery.description ? (
                  <p className="mt-2 text-muted">{gallery.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
