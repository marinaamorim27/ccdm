import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GalleryForm } from "@/components/admin/gallery-form";
import { GalleryGrid } from "@/components/admin/gallery-grid";
import { GalleryUploader } from "@/components/admin/gallery-uploader";
import { eventOptions } from "@/lib/admin/events/queries";
import { isUuid } from "@/lib/admin/fields";
import { getGalleryAdmin } from "@/lib/admin/galleries/queries";
import { activityOptions } from "@/lib/admin/news/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Galeria", robots: { index: false, follow: false } };

export default function EditGalleryPage(props: PageProps<"/admin/galerias/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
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
  const publishedLabel = gallery.publishedAt
    ? `${formatNewsDate(gallery.publishedAt)}, ${isoToLisbonInput(gallery.publishedAt).time}`
    : null;
  const count = gallery.items.length;

  return (
    <GalleryForm
      id={gallery.id}
      initial={gallery.values}
      display={gallery.display}
      publishedLabel={publishedLabel}
      activities={activities}
      events={events}
      notice={
        query.criada === "1" ? (
          <p role="status" className="border-l-4 border-ink bg-white px-4 py-3">
            Galeria criada. Acrescente agora as fotografias.
          </p>
        ) : null
      }
      removeDetails={
        gallery.canDelete ? (
          <p>
            {count === 0
              ? "Esta galeria não tem fotografias."
              : count === 1
                ? "A fotografia continua na biblioteca."
                : `As ${count} fotografias continuam na biblioteca.`}
          </p>
        ) : null
      }
    >
      <section
        aria-labelledby="fotografias"
        className="flex flex-col gap-5 border border-ink/15 bg-white p-4"
      >
        <h2 id="fotografias" className="font-semibold">
          Fotografias
        </h2>
        <GalleryUploader galleryId={gallery.id} />
        <GalleryGrid
          galleryId={gallery.id}
          items={gallery.items}
          coverMediaId={gallery.coverMediaId}
        />
      </section>
    </GalleryForm>
  );
}
