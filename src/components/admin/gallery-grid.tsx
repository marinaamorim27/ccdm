import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { GalleryItemForm } from "@/components/admin/gallery-item-form";
import { InlineEditor } from "@/components/admin/inline-editor";
import { LibrarySearch } from "@/components/admin/library-search";
import { MovableList } from "@/components/admin/movable-list";
import { MoveButtons } from "@/components/admin/move-buttons";
import { photoLabel } from "@/lib/admin/media/options";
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
        <MovableList
          ids={items.map((row) => row.mediaId)}
          className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 lg:grid-cols-5"
        >
          {items.map((item, index) => {
            const label = photoLabel(item.alt, `Fotografia ${index + 1}`);
            const isCover = item.mediaId === coverMediaId;
            return (
              <li key={item.mediaId} className="flex min-w-0 flex-col gap-2">
                <div className="relative bg-paper-deep">
                  {item.thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniatura privada por URL assinado de curta duração
                    <img
                      src={item.thumbUrl}
                      alt={label}
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <span className="flex aspect-square items-center justify-center p-2 text-sm">
                      {label}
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
                  label={label}
                  action={moveGalleryItem}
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
                    initial={{ caption: item.caption }}
                  />
                </InlineEditor>
                {isCover ? null : (
                  <form action={setGalleryCover}>
                    <input type="hidden" name="gallery_id" value={galleryId} />
                    <input type="hidden" name="media_id" value={item.mediaId} />
                    <button
                      type="submit"
                      aria-label={`Usar «${label}» como capa`}
                      className="min-h-11 text-left text-sm font-medium underline underline-offset-4"
                    >
                      Usar como capa
                    </button>
                  </form>
                )}
                <div className="-ml-4">
                  <ConfirmDelete
                    title={label}
                    id={item.mediaId}
                    action={removeGalleryItem}
                    fields={fields}
                    labels={{
                      trigger: "Retirar da galeria",
                      triggerAria: `Retirar «${label}» da galeria`,
                      heading: `Retirar «${label}» da galeria?`,
                      warning: "A fotografia continua na biblioteca.",
                      confirm: "Retirar",
                      pending: "A retirar…",
                    }}
                  />
                </div>
              </li>
            );
          })}
        </MovableList>
      )}
    </div>
  );
}
