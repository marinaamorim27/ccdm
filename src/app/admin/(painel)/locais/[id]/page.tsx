import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { LocationForm } from "@/components/admin/location-form";
import { isUuid } from "@/lib/admin/fields";
import { deleteLocation } from "@/lib/admin/locations/actions";
import { findLocationUses, getLocationAdmin } from "@/lib/admin/locations/queries";
import { hasMinRole } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Local", robots: { index: false, follow: false } };

export default function EditLocationPage(props: PageProps<"/admin/locais/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/locais" className="underline underline-offset-4">
        Voltar aos locais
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
}: Pick<PageProps<"/admin/locais/[id]">, "params" | "searchParams">) {
  const session = await requireStaff("editor");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [location, uses] = await Promise.all([
    getLocationAdmin(supabase, id),
    findLocationUses(supabase, id),
  ]);
  if (!location) notFound();

  return (
    <>
      <h1 className="mt-4 text-3xl font-bold break-words">{location.name}</h1>
      <div className="mt-6">
        <LocationForm
          id={location.id}
          savedMessage={query.guardado === "1" ? "Guardado." : undefined}
          initial={{
            name: location.name,
            address: location.address ?? "",
            maps_url: location.maps_url ?? "",
            notes: location.notes ?? "",
          }}
        />
      </div>
      <section aria-labelledby="usos" className="mt-10 border-t border-ink/15 pt-6">
        <h2 id="usos" className="font-semibold">
          Onde é usado
        </h2>
        {uses.length === 0 ? (
          <p className="mt-1 text-muted">Este local não está a ser usado.</p>
        ) : (
          <ul className="mt-2 list-disc pl-5">
            {uses.map((use) => (
              <li key={use.label}>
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
      {hasMinRole(session.role, "direcao") ? (
        <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
          <h2 id="eliminar" className="font-semibold">
            Eliminar local
          </h2>
          <p className="mt-1 text-sm text-muted">
            Só é possível eliminar um local que não esteja a ser usado.
          </p>
          <div className="mt-3">
            <ConfirmDelete title={location.name} id={location.id} action={deleteLocation} />
          </div>
        </section>
      ) : null}
    </>
  );
}
