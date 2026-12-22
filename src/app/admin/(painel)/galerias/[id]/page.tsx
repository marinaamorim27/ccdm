import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { GalleryForm } from "@/components/admin/gallery-form";
import { GalleryUploader } from "@/components/admin/gallery-uploader";
import { StatusBadge } from "@/components/admin/status-badge";
import { SAVED_MESSAGE, parseIntent } from "@/lib/admin/content-form";
import { eventOptions } from "@/lib/admin/events/queries";
import { isUuid } from "@/lib/admin/fields";
import { deleteGallery } from "@/lib/admin/galleries/actions";
import { getGalleryAdmin } from "@/lib/admin/galleries/queries";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Galeria", robots: { index: false, follow: false } };

export default function EditGalleryPage(props: PageProps<"/admin/galerias/[id]">) {
  return (
    <main id="conteudo" className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <Link href="/admin/galerias" className="underline underline-offset-4">
        Voltar às galerias
      </Link>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Editor params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Editor({
  params,
  searchParams,
}: Pick<PageProps<"/admin/galerias/[id]">, "params" | "searchParams">) {
  const session = await requireStaff("editor");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [gallery, activities, events] = await Promise.all([
    getGalleryAdmin(supabase, session, id),
    activityOptions(supabase),
    eventOptions(supabase),
  ]);
  if (!gallery) notFound();

  let savedMessage: string | undefined;
  if (typeof query.guardado === "string") {
    const fd = new FormData();
    fd.set("intent", query.guardado);
    savedMessage = SAVED_MESSAGE[parseIntent(fd)];
  }
  const publishedLabel = gallery.publishedAt
    ? `${formatNewsDate(gallery.publishedAt)}, ${isoToLisbonInput(gallery.publishedAt).time}`
    : null;
  const count = gallery.items.length;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold break-words">{gallery.values.title}</h1>
        <StatusBadge status={gallery.display} />
      </div>
      {gallery.display === "publicado" ? (
        <p className="mt-2">
          <a
            href={`/galeria/${gallery.slug}`}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ver no site<span className="sr-only"> (abre num novo separador)</span>
          </a>
        </p>
      ) : null}
      {query.criada === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Galeria criada. Acrescente agora as fotografias.
        </p>
      ) : null}
      <section aria-labelledby="dados" className="mt-6 max-w-3xl">
        <h2 id="dados" className="sr-only">
          Dados da galeria
        </h2>
        <GalleryForm
          id={gallery.id}
          initial={gallery.values}
          display={gallery.display}
          publishedLabel={publishedLabel}
          activities={activities}
          events={events}
          savedMessage={savedMessage}
        />
      </section>
      <section aria-labelledby="acrescentar" className="mt-12 max-w-3xl">
        <h2 id="acrescentar" className="text-2xl font-bold">
          Acrescentar fotografias
        </h2>
        <div className="mt-4">
          <GalleryUploader galleryId={gallery.id} />
        </div>
      </section>
      <section aria-labelledby="fotografias" className="mt-12">
        <h2 id="fotografias" className="text-2xl font-bold">
          Fotografias
        </h2>
        {count === 0 ? (
          <p className="mt-2 text-muted">Ainda não há fotografias nesta galeria.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
            {gallery.items.map((item) => (
              <li key={item.mediaId} className="flex flex-col gap-2">
                {item.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.thumbUrl}
                    alt={item.alt}
                    className="aspect-square w-full object-cover"
                  />
                ) : null}
                <p className="text-sm break-words">{item.alt}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      {gallery.canDelete ? (
        <section aria-labelledby="eliminar" className="mt-12 border-t border-ink/15 pt-6">
          <h2 id="eliminar" className="font-semibold">
            Eliminar galeria
          </h2>
          <p className="mt-1 text-sm text-muted">
            A galeria sai do site e do painel. As fotografias ficam na biblioteca.
          </p>
          <div className="mt-3">
            <ConfirmDelete
              title={gallery.values.title}
              id={gallery.id}
              action={deleteGallery}
              details={
                <p>
                  {count === 1
                    ? "A fotografia continua na biblioteca."
                    : `As ${count} fotografias continuam na biblioteca.`}
                </p>
              }
            />
          </div>
        </section>
      ) : null}
    </>
  );
}
