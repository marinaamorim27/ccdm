import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditorCard } from "@/components/admin/editor-frame";
import { MediaEditForm } from "@/components/admin/media-edit-form";
import { photoLabel } from "@/lib/admin/media/options";
import { getMediaAdmin } from "@/lib/admin/media/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Fotografia", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function PhotoPage(props: PageProps<"/admin/fotografias/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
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
    <MediaEditForm
      id={photo.id}
      caption={photo.caption}
      title={photoLabel(photo.alt)}
      canDelete={photo.canDelete}
      uses={
        <EditorCard title="Onde está a ser usada">
          {photo.uses.length === 0 ? (
            <p className="text-muted">Não está a ser usada.</p>
          ) : (
            <ul className="flex flex-col gap-1">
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
        </EditorCard>
      }
    >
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
    </MediaEditForm>
  );
}
