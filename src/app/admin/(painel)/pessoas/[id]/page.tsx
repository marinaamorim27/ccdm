import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PersonForm } from "@/components/admin/person-form";
import { isUuid } from "@/lib/admin/fields";
import { findPersonRoles, getPersonAdmin } from "@/lib/admin/people/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pessoa", robots: { index: false, follow: false } };

export default function EditPersonPage(props: PageProps<"/admin/pessoas/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/pessoas/[id]">, "params">) {
  await requireStaff("direcao");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [person, roles] = await Promise.all([
    getPersonAdmin(supabase, id),
    findPersonRoles(supabase, id),
  ]);
  if (!person) notFound();

  return (
    <PersonForm
      id={person.id}
      photo={person.photo}
      roles={roles}
      initial={{
        name: person.name,
        bio: person.bio,
        photo_media_id: person.photo?.id ?? "",
        is_public: person.isPublic ? "on" : "",
      }}
    />
  );
}
