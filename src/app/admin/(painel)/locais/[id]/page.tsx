import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditorCard } from "@/components/admin/editor-frame";
import { LocationForm } from "@/components/admin/location-form";
import { isUuid } from "@/lib/admin/fields";
import { findLocationUses, getLocationAdmin } from "@/lib/admin/locations/queries";
import { hasMinRole } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Local", robots: { index: false, follow: false } };

export default function EditLocationPage(props: PageProps<"/admin/locais/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/locais/[id]">, "params">) {
  const session = await requireStaff("editor");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [location, uses] = await Promise.all([
    getLocationAdmin(supabase, id),
    findLocationUses(supabase, id),
  ]);
  if (!location) notFound();

  return (
    <LocationForm
      id={location.id}
      canDelete={hasMinRole(session.role, "direcao")}
      initial={{
        name: location.name,
        address: location.address ?? "",
        maps_url: location.maps_url ?? "",
        notes: location.notes ?? "",
      }}
      aside={
        <EditorCard title="Onde é usado">
          {uses.length === 0 ? (
            <p className="text-muted">Este local não está a ser usado.</p>
          ) : (
            <ul className="list-disc pl-5">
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
        </EditorCard>
      }
    />
  );
}
