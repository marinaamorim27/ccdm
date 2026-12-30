import type { Intent } from "@/lib/admin/content-form";

export const GALLERY_NEEDS_PHOTOS = "Acrescente pelo menos uma fotografia antes de publicar.";

/** Uma galeria sem fotografias não se publica nem se agenda. */
export function galleryPublishError(intent: Intent, photoCount: number): string | null {
  return (intent === "publish" || intent === "schedule") && photoCount === 0
    ? GALLERY_NEEDS_PHOTOS
    : null;
}

/** Capa ao publicar: a escolhida, se ainda lá estiver; senão a primeira fotografia. */
export function coverForPublish(
  currentCover: string | null,
  orderedMediaIds: string[],
): string | null {
  if (currentCover && orderedMediaIds.includes(currentCover)) return currentCover;
  return orderedMediaIds[0] ?? null;
}

export const LAST_PHOTO_PUBLISHED =
  "Uma galeria publicada precisa de pelo menos uma fotografia. Retire-a do site primeiro.";
export const ALREADY_IN_GALLERY = "Esta fotografia já está na galeria.";
