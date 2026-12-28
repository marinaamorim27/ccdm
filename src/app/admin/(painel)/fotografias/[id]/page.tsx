import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { MediaEditForm } from "@/components/admin/media-edit-form";
import { photoLabel } from "@/lib/admin/media/options";
import { deleteMedia } from "@/lib/admin/media/actions";
import { getMediaAdmin } from "@/lib/admin/media/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Fotografia", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function PhotoPage(props: PageProps<"/admin/fotografias/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <Link href="/admin/fotografias" className="underline underline-offset-4">
        Voltar às fotografias
      </Link>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Detail params={props.params} />
      </Suspense>
    </main>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/fotografias/[id]">["params"] }) {
  const session = await requireStaff("editor");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const photo = await getMediaAdmin(await createClient(), session, id);
  if (!photo) notFound();

  return (
    <>
      <h1 className="mt-4 text-3xl font-bold break-words">Fotografia</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div>
          {photo.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL assinado de curta duração (fotografia privada)
            <img
              src={photo.url}
              alt={photoLabel(photo.alt)}
              width={photo.width ?? undefined}
              height={photo.height ?? undefined}
              className="h-auto w-full border border-ink/15"
            />
          ) : null}
          <p className="mt-2 text-sm text-muted">
            {photo.isPublic
              ? "Visível no site (usada em conteúdo publicado)."
              : "Privada: não está visível no site."}
          </p>
        </div>
        <div className="flex flex-col gap-8">
          <MediaEditForm
            id={photo.id}
            alt={photo.alt}
            caption={photo.caption}
            credit={photo.credit}
          />
          <section aria-labelledby="usos">
            <h2 id="usos" className="font-semibold">
              Onde está a ser usada
            </h2>
            {photo.uses.length === 0 ? (
              <p className="mt-2 text-muted">Não está a ser usada.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1">
                {photo.uses.map((use) => (
                  <li key={`${use.table}:${use.id}`}>
                    {use.href ? (
                      <Link href={use.href} className="underline underline-offset-4">
                        {use.label}
                      </Link>
                    ) : (
                      use.label
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {photo.canDelete ? (
            <ConfirmDelete title={photoLabel(photo.alt)} id={photo.id} action={deleteMedia} />
          ) : null}
        </div>
      </div>
    </>
  );
}
