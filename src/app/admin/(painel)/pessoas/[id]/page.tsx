import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { PersonForm } from "@/components/admin/person-form";
import { isUuid } from "@/lib/admin/fields";
import { deletePerson } from "@/lib/admin/people/actions";
import { findPersonRoles, getPersonAdmin } from "@/lib/admin/people/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pessoa", robots: { index: false, follow: false } };

export default function EditPersonPage(props: PageProps<"/admin/pessoas/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/pessoas" className="underline underline-offset-4">
        Voltar às pessoas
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
}: Pick<PageProps<"/admin/pessoas/[id]">, "params" | "searchParams">) {
  await requireStaff("direcao");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [person, roles] = await Promise.all([
    getPersonAdmin(supabase, id),
    findPersonRoles(supabase, id),
  ]);
  if (!person) notFound();

  return (
    <>
      <h1 className="mt-4 text-3xl font-bold break-words">{person.name}</h1>
      <div className="mt-6">
        <PersonForm
          id={person.id}
          photo={person.photo}
          savedMessage={query.guardado === "1" ? "Guardado." : undefined}
          initial={{
            name: person.name,
            bio: person.bio,
            photo_media_id: person.photo?.id ?? "",
            is_public: person.isPublic ? "on" : "",
          }}
        />
      </div>
      <section aria-labelledby="funcoes" className="mt-10 border-t border-ink/15 pt-6">
        <h2 id="funcoes" className="font-semibold">
          Funções no clube
        </h2>
        {roles.length === 0 ? (
          <p className="mt-1 text-muted">
            Ainda sem funções. Escolha esta pessoa na Direção ou nos responsáveis de uma atividade.
          </p>
        ) : (
          <ul className="mt-2 list-disc pl-5">
            {roles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
        <h2 id="eliminar" className="font-semibold">
          Eliminar pessoa
        </h2>
        <div className="mt-3">
          <ConfirmDelete
            title={person.name}
            id={person.id}
            action={deletePerson}
            details={
              roles.length ? (
                <>
                  <p>Também sai de:</p>
                  <ul className="list-disc pl-5">
                    {roles.map((role) => (
                      <li key={role}>{role}</li>
                    ))}
                  </ul>
                </>
              ) : null
            }
          />
        </div>
      </section>
    </>
  );
}
