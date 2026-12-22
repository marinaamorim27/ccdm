import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { ContactForm } from "@/components/admin/contact-form";
import { InlineEditor } from "@/components/admin/inline-editor";
import { MoveButtons } from "@/components/admin/move-buttons";
import { deleteContact, moveContact } from "@/lib/admin/contacts/actions";
import { listContactsAdmin } from "@/lib/admin/contacts/queries";
import { CONTACT_KIND_LABEL } from "@/lib/admin/contacts/schema";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contactos", robots: { index: false, follow: false } };

export default function ContactsAdminPage(props: PageProps<"/admin/contactos">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Contactos</h1>
      <p className="mt-2 text-muted">
        Os contactos do clube, pela ordem em que aparecem na página «Contactos» e no rodapé.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Contacts searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Contacts({
  searchParams,
}: {
  searchParams: PageProps<"/admin/contactos">["searchParams"];
}) {
  await requireStaff("direcao");
  const [params, contacts] = await Promise.all([
    searchParams,
    createClient().then(listContactsAdmin),
  ]);
  const notice =
    params.guardado === "1"
      ? "Contacto acrescentado."
      : params.eliminado === "1"
        ? "Contacto eliminado."
        : null;

  return (
    <>
      {notice ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          {notice}
        </p>
      ) : null}
      {contacts.length === 0 ? (
        <p className="mt-8">Ainda não há contactos. Acrescente o primeiro abaixo.</p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {contacts.map((contact, index) => (
            <li key={contact.id}>
              <InlineEditor
                summary={
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="font-semibold break-words">{contact.label}</span>
                      <span className="text-sm text-muted">
                        {" "}
                        ({CONTACT_KIND_LABEL[contact.kind]})
                      </span>
                      {contact.is_public ? null : (
                        <span className="text-accent-ink"> Escondido do site</span>
                      )}
                      <span className="block break-words">{contact.value}</span>
                    </span>
                    <MoveButtons
                      id={contact.id}
                      label={contact.label}
                      action={moveContact}
                      first={index === 0}
                      last={index === contacts.length - 1}
                    />
                  </div>
                }
              >
                <ContactForm
                  id={contact.id}
                  idPrefix={contact.id}
                  initial={{
                    kind: contact.kind,
                    label: contact.label,
                    value: contact.value,
                    url:
                      contact.kind === "social" || contact.kind === "other"
                        ? (contact.url ?? "")
                        : "",
                    is_public: contact.is_public ? "on" : "",
                  }}
                />
                <div className="mt-4">
                  <ConfirmDelete title={contact.label} id={contact.id} action={deleteContact} />
                </div>
              </InlineEditor>
            </li>
          ))}
        </ul>
      )}
      <section
        aria-labelledby="novo-contacto"
        className="mt-8 border border-ink/15 bg-white px-4 py-4"
      >
        <h2 id="novo-contacto" className="text-xl font-semibold">
          Novo contacto
        </h2>
        <div className="mt-3">
          <ContactForm
            id={null}
            idPrefix="novo"
            initial={{ kind: "email", label: "", value: "", url: "", is_public: "on" }}
          />
        </div>
      </section>
    </>
  );
}
