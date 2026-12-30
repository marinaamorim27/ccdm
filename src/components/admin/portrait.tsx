import type { PhotoOption } from "@/lib/admin/media/options";

/** Quem já tem fotografia mostra-a; quem não tem fica com um círculo vazio. */
export function Portrait({ photo }: { photo: PhotoOption | null }) {
  const shape = "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full";
  if (photo)
    return (
      <span className={`${shape} bg-ink/10`} title="Com fotografia">
        {photo.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- endereço assinado, de curta duração
          <img src={photo.thumbUrl} alt="" className="size-full object-cover object-[50%_25%]" />
        ) : null}
        <span className="sr-only">Com fotografia</span>
      </span>
    );
  return (
    <span
      className={`${shape} border-2 border-dashed border-ink/30 text-ink/40`}
      title="Sem fotografia"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0z" />
      </svg>
      <span className="sr-only">Sem fotografia</span>
    </span>
  );
}
