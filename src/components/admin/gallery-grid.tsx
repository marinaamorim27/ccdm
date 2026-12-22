import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { GalleryItemForm } from "@/components/admin/gallery-item-form";
import { InlineEditor } from "@/components/admin/inline-editor";
import { LibrarySearch } from "@/components/admin/library-search";
import { MoveButtons } from "@/components/admin/move-buttons";
import { moveGalleryItem, removeGalleryItem, setGalleryCover } from "@/lib/admin/galleries/actions";
import type { GalleryItemAdmin } from "@/lib/admin/galleries/queries";

/** As fotografias da galeria, pela ordem do site, com as ações de cada uma. */
export function GalleryGrid({
  galleryId,
  items,
  coverMediaId,
}: {
  galleryId: string;
  items: GalleryItemAdmin[];
  coverMediaId: string | null;
}) {
  const fields = { gallery_id: galleryId };
  return (
    <div className="flex flex-col gap-4">
      <LibrarySearch galleryId={galleryId} />
      {items.length === 0 ? (
        <p className="text-muted">Ainda não há fotografias nesta galeria.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item, index) => {
            const isCover = item.mediaId === coverMediaId;
            return (
              <li key={item.mediaId} className="flex min-w-0 flex-col gap-2">
                <div className="relative bg-paper-deep">
                  {item.thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniatura privada por URL assinado de curta duração
                    <img
                      src={item.thumbUrl}
                      alt={item.alt}
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <span className="flex aspect-square items-center justify-center p-2 text-sm">
                      {item.alt}
                    </span>
                  )}
                  {isCover ? (
                    <span className="absolute top-2 left-2 bg-ink px-2 py-0.5 text-sm font-semibold text-white">
                      Capa
                    </span>
                  ) : null}
                </div>
                <MoveButtons
                  id={item.mediaId}
                  label={item.alt}
                  action={moveGalleryItem}
                  first={index === 0}
                  last={index === items.length - 1}
                  fields={fields}
                />
                <InlineEditor
                  summary={
                    <p className="text-sm break-words text-muted">
                      {item.caption || "Sem legenda."}
                    </p>
                  }
                >
                  <GalleryItemForm
                    galleryId={galleryId}
                    mediaId={item.mediaId}
                    initial={{ caption: item.caption, alt: item.alt }}
                  />
                </InlineEditor>
                {isCover ? null : (
                  <form action={setGalleryCover}>
                    <input type="hidden" name="gallery_id" value={galleryId} />
                    <input type="hidden" name="media_id" value={item.mediaId} />
                    <button
                      type="submit"
                      aria-label={`Usar «${item.alt}» como capa`}
                      className="min-h-11 text-left text-sm font-medium underline underline-offset-4"
                    >
                      Usar como capa
                    </button>
                  </form>
                )}
                <div className="-ml-4">
                  <ConfirmDelete
                    title={item.alt}
                    id={item.mediaId}
                    action={removeGalleryItem}
                    fields={fields}
                    labels={{
                      trigger: "Retirar da galeria",
                      triggerAria: `Retirar «${item.alt}» da galeria`,
                      heading: `Retirar «${item.alt}» da galeria?`,
                      warning: "A fotografia continua na biblioteca.",
                      confirm: "Retirar",
                      pending: "A retirar…",
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
